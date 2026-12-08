package com.rcvektor.app

import io.ktor.client.HttpClient
import io.ktor.client.request.forms.submitForm
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.contentType
import io.ktor.http.isSuccess
import io.ktor.http.parameters
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

/**
 * Firebase project settings. The Web API key identifies the project; it is not a secret
 * (it is shipped inside every Firebase app). Firebase console → Project settings → General.
 */
object AuthConfig {
    const val API_KEY = ""

    /** For local tests with the Firebase Auth emulator, e.g. "10.0.2.2:9099". Keep null in production. */
    var emulatorHost: String? = null

    val isConfigured get() = API_KEY.isNotBlank()
}

/** Signed-in account. [refreshToken] lets the app stay signed in between launches. */
data class Account(
    val email: String,
    val name: String,
    val verified: Boolean,
    val idToken: String,
    val refreshToken: String,
)

/** A Firebase error code such as EMAIL_EXISTS, or NETWORK / NOT_CONFIGURED. */
class AuthException(val code: String) : Exception(code)

object Auth {
    private val http = HttpClient()
    private val json = Json { ignoreUnknownKeys = true }

    private fun base(service: String) = AuthConfig.emulatorHost
        ?.let { "http://$it/$service.googleapis.com" }
        ?: "https://$service.googleapis.com"

    private suspend fun call(method: String, lang: Lang, body: JsonObject): JsonObject {
        if (!AuthConfig.isConfigured) throw AuthException("NOT_CONFIGURED")
        val response = try {
            http.post("${base("identitytoolkit")}/v1/accounts:$method?key=${AuthConfig.API_KEY}") {
                contentType(ContentType.Application.Json)
                header("X-Firebase-Locale", lang.name.lowercase()) // language of the e-mails
                setBody(body.toString())
            }
        } catch (e: Exception) {
            throw AuthException("NETWORK")
        }
        return parse(response)
    }

    private suspend fun parse(response: HttpResponse): JsonObject {
        val obj = try {
            json.parseToJsonElement(response.bodyAsText()).jsonObject
        } catch (e: Exception) {
            throw AuthException("NETWORK")
        }
        if (!response.status.isSuccess()) {
            val msg = (obj["error"] as? JsonObject)?.get("message")?.jsonPrimitive?.content ?: "UNKNOWN"
            // e.g. "WEAK_PASSWORD : Password should be at least 6 characters"
            throw AuthException(msg.substringBefore(" ").substringBefore(":"))
        }
        return obj
    }

    private fun JsonObject.str(key: String) = (this[key] as? JsonPrimitive)?.content ?: ""

    /** Creates the account, saves the driver name and sends the confirmation e-mail. */
    suspend fun signUp(name: String, email: String, password: String, lang: Lang): Account {
        val r = call("signUp", lang, buildJsonObject {
            put("email", email); put("password", password); put("returnSecureToken", true)
        })
        val idToken = r.str("idToken")
        call("update", lang, buildJsonObject {
            put("idToken", idToken); put("displayName", name); put("returnSecureToken", false)
        })
        sendVerification(idToken, lang)
        return Account(r.str("email"), name, false, idToken, r.str("refreshToken"))
    }

    suspend fun signIn(email: String, password: String, lang: Lang): Account {
        val r = call("signInWithPassword", lang, buildJsonObject {
            put("email", email); put("password", password); put("returnSecureToken", true)
        })
        return refreshInfo(Account(r.str("email"), r.str("displayName"), false, r.str("idToken"), r.str("refreshToken")), lang)
    }

    suspend fun sendVerification(idToken: String, lang: Lang) {
        call("sendOobCode", lang, buildJsonObject { put("requestType", "VERIFY_EMAIL"); put("idToken", idToken) })
    }

    suspend fun sendPasswordReset(email: String, lang: Lang) {
        call("sendOobCode", lang, buildJsonObject { put("requestType", "PASSWORD_RESET"); put("email", email) })
    }

    /** Reads the account from the server (is the e-mail confirmed yet?). */
    suspend fun refreshInfo(account: Account, lang: Lang): Account {
        val r = call("lookup", lang, buildJsonObject { put("idToken", account.idToken) })
        val user = r["users"]!!.jsonArray.first().jsonObject
        return account.copy(
            email = user.str("email"),
            name = user.str("displayName").ifBlank { account.name },
            verified = (user["emailVerified"] as? JsonPrimitive)?.boolean == true,
        )
    }

    /** Gets a fresh ID token from a saved refresh token (ID tokens expire after one hour). */
    suspend fun renew(account: Account, lang: Lang): Account {
        if (!AuthConfig.isConfigured) throw AuthException("NOT_CONFIGURED")
        val response = try {
            http.submitForm(
                "${base("securetoken")}/v1/token?key=${AuthConfig.API_KEY}",
                parameters { append("grant_type", "refresh_token"); append("refresh_token", account.refreshToken) }
            )
        } catch (e: Exception) {
            throw AuthException("NETWORK")
        }
        val r = parse(response)
        return refreshInfo(account.copy(idToken = r.str("id_token"), refreshToken = r.str("refresh_token")), lang)
    }

    // ---- Saved session ------------------------------------------------------
    fun save(account: Account) {
        Prefs.set("auth_email", account.email)
        Prefs.set("auth_name", account.name)
        Prefs.set("auth_verified", if (account.verified) "1" else "0")
        Prefs.set("auth_refresh", account.refreshToken)
    }

    fun load(): Account? {
        val refresh = Prefs.get("auth_refresh")
        if (refresh.isNullOrEmpty()) return null
        return Account(
            email = Prefs.get("auth_email").orEmpty(),
            name = Prefs.get("auth_name").orEmpty(),
            verified = Prefs.get("auth_verified") == "1",
            idToken = "",
            refreshToken = refresh,
        )
    }

    fun clear() {
        listOf("auth_email", "auth_name", "auth_verified", "auth_refresh").forEach { Prefs.set(it, "") }
    }
}

/** User-facing message for an [AuthException] code. */
fun authMessage(code: String, L: Lang): String = when (code) {
    "EMAIL_EXISTS" -> L.pick("Un compte existe déjà avec cette adresse e-mail", "An account already exists with this email", "Ya existe una cuenta con este correo")
    "EMAIL_NOT_FOUND", "INVALID_PASSWORD", "INVALID_LOGIN_CREDENTIALS" ->
        L.pick("E-mail ou mot de passe incorrect", "Incorrect email or password", "Correo o contraseña incorrectos")
    "INVALID_EMAIL" -> L.pick("Adresse e-mail invalide", "Invalid email address", "Correo no válido")
    "WEAK_PASSWORD" -> L.pick("Mot de passe trop faible", "Password too weak", "Contraseña demasiado débil")
    "USER_DISABLED" -> L.pick("Ce compte a été désactivé", "This account has been disabled", "Esta cuenta ha sido desactivada")
    "TOO_MANY_ATTEMPTS_TRY_LATER" -> L.pick("Trop de tentatives, réessayez plus tard", "Too many attempts, try again later", "Demasiados intentos, inténtalo más tarde")
    "TOKEN_EXPIRED", "INVALID_ID_TOKEN", "USER_NOT_FOUND", "INVALID_REFRESH_TOKEN" ->
        L.pick("Session expirée, reconnectez-vous", "Session expired, please sign in again", "Sesión caducada, vuelve a iniciar sesión")
    "NETWORK" -> L.pick("Pas de connexion internet", "No internet connection", "Sin conexión a internet")
    "NOT_CONFIGURED" -> L.pick("Comptes pas encore configurés (clé Firebase manquante)", "Accounts not set up yet (missing Firebase key)", "Cuentas aún no configuradas (falta la clave de Firebase)")
    else -> L.pick("Une erreur est survenue ($code)", "Something went wrong ($code)", "Se ha producido un error ($code)")
}

package com.smilecover.momacode

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import androidx.core.content.FileProvider
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import java.io.File
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean
import javax.net.ssl.HttpsURLConnection
import kotlin.concurrent.thread

@InvokeArg
class ApkRequest {
    lateinit var version: String
    lateinit var asset: String
    lateinit var digest: String
    lateinit var progress: Channel
    var size: Long = 0
}

@TauriPlugin
class ApkUpdater(private val host: Activity) : Plugin(host) {
    private val busy = AtomicBoolean(false)
    private val cancelled = AtomicBoolean(false)
    @Volatile private var connection: HttpsURLConnection? = null

    @Command
    fun cancel(invoke: Invoke) {
        cancelled.set(true)
        // A read can otherwise remain blocked until the socket timeout.
        connection?.let { active ->
            thread(name = "Momacode cancel") { runCatching { active.disconnect() } }
        }
        invoke.resolve()
    }

    @Command
    fun install(invoke: Invoke) {
        val request = invoke.parseArgs(ApkRequest::class.java)
        if (!busy.compareAndSet(false, true)) {
            invoke.reject("已有更新任务进行中。")
            return
        }
        cancelled.set(false)
        thread(name = "Momacode APK") {
            val dir = File(host.cacheDir, "updates")
            // Keep unverified bytes outside the directory exposed by FileProvider.
            val partial = File(host.cacheDir, "Momacode-partial.apk")
            val apk = File(dir, "Momacode.apk")
            try {
                val r = request
                require(r.version.matches(Regex("""[0-9]{1,9}\.[0-9]{1,9}\.[0-9]{1,9}""")) &&
                    r.asset.matches(Regex("""Android-(arm64-v8a|armeabi-v7a|x86|x86_64|universal)\.apk""")) &&
                    r.digest.matches(Regex("[a-f0-9]{64}")) && r.size in 1..(512L * 1024 * 1024)) {
                    "安装包信息不完整，请重新检查更新。"
                }
                if (!dir.isDirectory && !dir.mkdirs()) throw IOException()
                partial.delete()
                val cached = apk.length() == r.size && checksum(apk) == r.digest
                if (!cached) {
                    apk.delete()
                    if (dir.usableSpace < r.size + 1048576) error("可用空间不足，请清理空间后重试。")
                    download(r, partial)
                }
                if (cancelled.get()) throw Cancelled()
                r.progress.sendObject(listOf(r.size, r.size, true))
                verify(if (cached) apk else partial, r.version)
                if (!cached && !partial.renameTo(apk)) throw IOException()
                host.runOnUiThread {
                    try {
                        invoke.resolveObject(if (cancelled.get()) "cancelled" else present(apk))
                    } catch (_: ActivityNotFoundException) {
                        invoke.reject("无法打开系统安装程序，请检查设备设置。")
                    } catch (_: Exception) {
                        invoke.reject("系统禁止安装。请检查「安装未知应用」权限及设备限制。")
                    } finally {
                        busy.set(false)
                    }
                }
            } catch (e: Exception) {
                partial.delete()
                val stopped = cancelled.get()
                busy.set(false)
                when {
                    e is Cancelled || stopped -> invoke.resolveObject("cancelled")
                    e is SocketTimeoutException -> invoke.reject("下载超时，请检查网络后重试。")
                    e is IllegalStateException || e is IllegalArgumentException -> invoke.reject(e.message)
                    else -> invoke.reject("下载未完成，请检查 GitHub 连接和可用空间后重试。")
                }
            }
        }
    }

    private class Cancelled : Exception()

    private fun download(r: ApkRequest, file: File) {
        val name = "Momacode-${r.version}-${r.asset}"
        var url = URL("https://github.com/smilecover/Momacode/releases/download/v${r.version}/$name")
        repeat(5) {
            check(url.protocol == "https" && url.port in setOf(-1, 443) && url.userInfo == null &&
                url.host in setOf("github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com")) {
                "下载地址异常，已停止更新。"
            }
            if (cancelled.get()) throw Cancelled()
            val conn = url.openConnection() as HttpsURLConnection
            try {
                conn.instanceFollowRedirects = false
                conn.connectTimeout = 15000
                conn.readTimeout = 20000
                conn.setRequestProperty("Accept-Encoding", "identity")
                connection = conn
                if (cancelled.get()) throw Cancelled()
                val status = conn.responseCode
                if (status in setOf(301, 302, 303, 307, 308)) {
                    url = URL(url, conn.getHeaderField("Location") ?: throw IOException())
                    return@repeat
                }
                check(status == 200) { "下载失败（HTTP $status），请重新检查更新。" }
                check(conn.contentLengthLong == -1L || conn.contentLengthLong == r.size) { "安装包大小与发布记录不符。" }
                val hash = MessageDigest.getInstance("SHA-256")
                var bytes = 0L
                var last = 0L
                conn.inputStream.use { input ->
                    file.outputStream().buffered().use { output ->
                        val buf = ByteArray(64 * 1024)
                        while (true) {
                            if (cancelled.get()) throw Cancelled()
                            val n = input.read(buf)
                            if (n < 0) break
                            bytes += n
                            check(bytes <= r.size) { "下载内容超过安装包大小，已停止更新。" }
                            hash.update(buf, 0, n)
                            output.write(buf, 0, n)
                            val now = SystemClock.elapsedRealtime()
                            if (now - last >= 120 || bytes == r.size) {
                                r.progress.sendObject(listOf(bytes, r.size, false))
                                last = now
                            }
                        }
                    }
                }
                check(bytes == r.size && hash.hex() == r.digest) { "安装包不完整或 SHA-256 不匹配，请重试。" }
                return
            } finally {
                connection = null
                conn.disconnect()
            }
        }
        error("下载重定向次数过多。")
    }

    private fun MessageDigest.hex() = digest().joinToString("") { "%02x".format(it) }

    private fun checksum(file: File): String {
        val hash = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf = ByteArray(64 * 1024)
            while (true) {
                if (cancelled.get()) throw Cancelled()
                val n = input.read(buf)
                if (n < 0) break
                hash.update(buf, 0, n)
            }
        }
        return hash.hex()
    }

    @Suppress("DEPRECATION")
    private fun verify(file: File, version: String) {
        val pm = host.packageManager
        val flags = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
        val current = pm.getPackageInfo(host.packageName, flags)
        val next = pm.getPackageArchiveInfo(file.path, flags) ?: error("安装包无法解析或签名无效。")
        fun PackageInfo.code() = if (Build.VERSION.SDK_INT >= 28) longVersionCode else versionCode.toLong()
        fun PackageInfo.signers() = if (Build.VERSION.SDK_INT >= 28) signingInfo?.apkContentsSigners?.toSet() else signatures?.toSet()
        check(next.packageName == host.packageName && next.versionName == version && next.code() > current.code()) {
            "安装包不属于本应用或版本不高于当前版本。"
        }
        val trusted = current.signers()
        check(!trusted.isNullOrEmpty() && next.signers() == trusted) { "签名与当前应用不一致，无法覆盖安装。" }
    }

    private fun present(file: File): String {
        if (host.isFinishing || host.isDestroyed || !host.hasWindowFocus()) return "ready"
        if (Build.VERSION.SDK_INT >= 26 && !host.packageManager.canRequestPackageInstalls()) {
            host.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${host.packageName}")))
            return "permission"
        }
        val uri = FileProvider.getUriForFile(host, "${host.packageName}.fileprovider", file)
        host.startActivity(Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        })
        return "installer"
    }
}

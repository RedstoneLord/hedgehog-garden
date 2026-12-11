package dev.redstonelord.hedgehoggarden;

import java.io.IOException;
import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import javax.net.ssl.SSLHandshakeException;

public final class UpdateDiagnosticsTest {
    private static final long NOW = 1_700_000_000_000L;
    private static int checks;

    private static void equal(long actual, long expected) {
        if (actual != expected) throw new AssertionError(actual + " != " + expected);
        checks++;
    }

    private static void contains(String actual, String expected) {
        if (!actual.contains(expected)) throw new AssertionError(actual + " does not contain " + expected);
        checks++;
    }

    public static void main(String[] args) {
        equal(UpdateDiagnostics.retryDelay(429, "480", null, null, NOW), 480_000);
        equal(UpdateDiagnostics.retryDelay(403, null, "0", "1700003600", NOW), 3_600_000);
        equal(UpdateDiagnostics.retryDelay(403, "480", "0", "1700003600", NOW), 3_600_000);
        equal(UpdateDiagnostics.retryDelay(429, "Tue, 14 Nov 2023 22:23:20 GMT", null, null, NOW), 600_000);
        equal(UpdateDiagnostics.retryDelay(403, "bad", "0", "bad", NOW), UpdateDiagnostics.RETRY_INTERVAL);
        equal(UpdateDiagnostics.retryDelay(503, null, null, null, NOW), UpdateDiagnostics.RETRY_INTERVAL);
        equal(UpdateDiagnostics.retryDelay(404, "300", null, null, NOW), 0);
        UpdateDiagnostics.HttpFailure limited = new UpdateDiagnostics.HttpFailure(403, null, "0", "1700003600", NOW);
        equal(UpdateDiagnostics.backoff(limited), 3_600_000);
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.CHECK, limited), "лимит");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.CHECK, limited), "HTTP 403");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.CHECK,
            new UnknownHostException("host")), "(DNS)");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.DOWNLOAD,
            new SocketTimeoutException()), "скачать обновление");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.DOWNLOAD,
            new SocketTimeoutException()), "не ответил вовремя");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.CHECK,
            new IOException("Wrapped TLS", new SSLHandshakeException("bad cert"))), "защищённое соединение");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.CHECK,
            new ConnectException()), "доступ приложения к сети");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.DOWNLOAD,
            new UpdateDiagnostics.Problem(UpdateDiagnostics.Stage.VERIFY, "Подпись не совпала")), "проверить скачанное обновление");
        contains(UpdateDiagnostics.message(UpdateDiagnostics.Stage.DOWNLOAD,
            new IOException("disk")), "свободное место");
        equal(UpdateDiagnostics.backoff(new SocketTimeoutException()), 0);
        // Diagnostic messages never reveal an exception's raw URL or query parameters.
        String safe = UpdateDiagnostics.message(UpdateDiagnostics.Stage.DOWNLOAD, new IOException("https://example.invalid/token=secret"));
        if (safe.contains("secret")) throw new AssertionError("Unsafe raw exception");
        checks++;
        System.out.println("Updater diagnostics: " + checks + " checks passed.");
    }
}

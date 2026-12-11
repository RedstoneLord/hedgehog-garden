package dev.redstonelord.hedgehoggarden;

import java.io.IOException;
import java.net.ConnectException;
import java.net.NoRouteToHostException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import javax.net.ssl.SSLException;

/** Network failures are presented without showing URLs, headers or download tokens. */
final class UpdateDiagnostics {
    static final long RETRY_INTERVAL = 2 * 60 * 1000L;

    enum Stage {
        CHECK("проверить наличие обновлений"),
        DOWNLOAD("скачать обновление"),
        VERIFY("проверить скачанное обновление");

        final String description;
        Stage(String description) { this.description = description; }
    }

    static final class HttpFailure extends IOException {
        final int status;
        final long retryMillis;
        final boolean limited;

        HttpFailure(int status, String retryAfter, String remaining, String reset, long now) {
            super("GitHub returned HTTP " + status);
            this.status = status;
            limited = status == 429 || status == 403 && ("0".equals(remaining) || retryAfter != null);
            retryMillis = retryDelay(status, retryAfter, remaining, reset, now);
        }
    }

    static final class Problem extends IOException {
        final Stage stage;
        final String description;
        Problem(Stage stage, String description) {
            this(stage, description, null);
        }
        Problem(Stage stage, String description, Throwable cause) {
            super(description, cause);
            this.stage = stage;
            this.description = description;
        }
    }

    static long retryDelay(int status, String retryAfter, String remaining, String reset, long now) {
        if (status != 403 && status != 429 && status != 503) return 0;
        long delay = RETRY_INTERVAL;
        if (retryAfter != null) {
            try {
                delay = Math.max(delay, Math.multiplyExact(Long.parseLong(retryAfter.trim()), 1000L));
            } catch (RuntimeException invalidSeconds) {
                try {
                    delay = Math.max(delay, ZonedDateTime.parse(retryAfter, DateTimeFormatter.RFC_1123_DATE_TIME)
                        .toInstant().toEpochMilli() - now);
                } catch (RuntimeException invalidDate) { /* use ordinary backoff */ }
            }
        }
        if ("0".equals(remaining) && reset != null) {
            try {
                delay = Math.max(delay, Math.subtractExact(Math.multiplyExact(Long.parseLong(reset), 1000L), now));
            } catch (RuntimeException invalidReset) { /* use ordinary backoff */ }
        }
        return delay;
    }

    static long backoff(Exception error) {
        return error instanceof HttpFailure ? ((HttpFailure) error).retryMillis : 0;
    }

    static String message(Stage stage, Exception error) {
        String reason;
        if (error instanceof HttpFailure) {
            HttpFailure http = (HttpFailure) error;
            if (http.limited) reason = "GitHub ограничил число запросов. Возможно, исчерпан лимит общего IP-адреса VPN.";
            else if (http.status == 403) reason = "GitHub отклонил запрос. Проверь настройки VPN или попробуй другой сервер.";
            else if (http.status == 404) reason = "Файл или список выпусков недоступен на GitHub.";
            else if (http.status >= 500) reason = "Сервис GitHub временно недоступен.";
            else reason = "GitHub вернул неожиданный ответ.";
            reason += " (HTTP " + http.status + ")";
        } else if (error instanceof Problem) {
            Problem problem = (Problem) error;
            stage = problem.stage;
            reason = problem.description;
        } else if (hasCause(error, UnknownHostException.class)) {
            reason = "Не удалось найти адрес GitHub (DNS). Проверь сеть и VPN.";
        } else if (hasCause(error, SocketTimeoutException.class)) {
            reason = "Сервер не ответил вовремя. Попробуй другую сеть или сервер VPN.";
        } else if (hasCause(error, SSLException.class)) {
            reason = "Не удалось установить защищённое соединение. Проверь дату и время телефона и настройки VPN.";
        } else if (hasCause(error, ConnectException.class) || hasCause(error, NoRouteToHostException.class)) {
            reason = "Нет соединения с сервером. Проверь интернет, VPN и доступ приложения к сети.";
        } else if (stage == Stage.CHECK) {
            reason = "Не удалось получить или прочитать список выпусков GitHub. Проверь интернет и VPN.";
        } else if (stage == Stage.DOWNLOAD) {
            reason = "Не удалось сохранить файл. Проверь соединение и свободное место на телефоне.";
        } else {
            reason = "Не удалось подтвердить подлинность или сохранить APK. Он не будет установлен.";
        }
        return "Не удалось " + stage.description + ".\n\n" + reason;
    }

    private static boolean hasCause(Throwable error, Class<?> type) {
        for (int depth = 0; error != null && depth < 16; ++depth, error = error.getCause()) {
            if (type.isInstance(error)) return true;
        }
        return false;
    }
}

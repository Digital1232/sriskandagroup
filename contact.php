<?php
/**
 * Sri Skanda — contact form mailer (Hostinger shared hosting, PHP 8.2+).
 *
 * Sends through your Hostinger mailbox over authenticated SMTP when
 * mail-config.php is filled in (recommended), otherwise falls back to PHP mail(). The sender address is built from your
 * own domain (no-reply@yourdomain), as Hostinger recommends, and the
 * visitor's email is set as Reply-To so you can answer them directly.
 */

// ---- Settings -------------------------------------------------------------
// Every enquiry goes to all of these addresses (add or remove lines as needed)
// Destination approved for website enquiries.
const RECIPIENTS    = [
    'sales@sriskandagroup.in',
];
const SITE_NAME     = 'Sri Skanda Website';
const SENDER_LOCAL  = 'no-reply';          // no-reply@<your domain>
const SENDER_DOMAIN = 'sriskandagroup.in';  // verified Hostinger website domain
const MIN_SECONDS   = 3;                   // reject forms submitted faster than this (bots)
const MAX_PER_HOUR  = 5;                   // per visitor IP
// ---------------------------------------------------------------------------

// SMTP settings live in mail-config.php (edit that file in Hostinger File Manager).
$SMTP = is_file(__DIR__ . '/mail-config.php') ? (require __DIR__ . '/mail-config.php') : [];
$useSmtp = !empty($SMTP['username']) && !empty($SMTP['password']) && !str_contains($SMTP['password'], 'PUT-YOUR');

/** Minimal authenticated SMTP sender (SSL on 465 or STARTTLS on 587). */
function smtp_send(array $c, string $from, array $to, string $rawHeaders, string $body, ?string &$err = null): bool {
    $secure = $c['secure'] ?? 'ssl';
    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $c['host'] . ':' . (int)$c['port'];
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $c['host']]]);
    $fp = @stream_socket_client($remote, $errno, $errstr, 20, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) { $err = "connect: $errstr"; return false; }
    stream_set_timeout($fp, 20);
    $read = function () use ($fp) { $out = ''; while (($l = fgets($fp, 1024)) !== false) { $out .= $l; if (strlen($l) < 4 || $l[3] === ' ') break; } return $out; };
    $cmd  = function (string $line, array $okCodes) use ($fp, $read, &$err): bool {
        if ($line !== '') fwrite($fp, $line . "\r\n");
        $resp = $read();
        if (!in_array((int)substr($resp, 0, 3), $okCodes, true)) { $err = trim((preg_match('/^(EHLO|STARTTLS|MAIL|RCPT|DATA)/', $line, $m) ? $m[1] : 'step') . ' => ' . $resp); return false; }
        return true;
    };
    $helo = preg_replace('/[^a-z0-9.-]/i', '', $_SERVER['SERVER_NAME'] ?? 'localhost') ?: 'localhost';
    $ok = $cmd('', [220]) && $cmd("EHLO $helo", [250]);
    if ($ok && $secure === 'tls') {
        $ok = $cmd('STARTTLS', [220]) && stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT) && $cmd("EHLO $helo", [250]);
    }
    $ok = $ok && $cmd('AUTH LOGIN', [334]) && $cmd(base64_encode($c['username']), [334]) && $cmd(base64_encode($c['password']), [235])
        && $cmd("MAIL FROM:<$from>", [250]);
    if ($ok) {   // send once to every recipient; carry on if one address is refused
        $accepted = 0; $refused = [];
        foreach ($to as $rcpt) { if ($cmd("RCPT TO:<$rcpt>", [250, 251])) $accepted++; else $refused[] = $err; }
        if ($refused) error_log('Contact form SMTP refused: ' . implode(' | ', $refused));
        $ok = $accepted > 0 && $cmd('DATA', [354]);
    }
    if ($ok) {
        $data = $rawHeaders . "\r\n\r\n" . preg_replace('/^\./m', '..', str_replace("\n", "\r\n", $body));
        $ok = $cmd($data . "\r\n.", [250]);
    }
    @fwrite($fp, "QUIT\r\n"); fclose($fp);
    return $ok;
}

date_default_timezone_set('Asia/Kolkata');
header('X-Content-Type-Options: nosniff');
$wantsJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function respond(bool $ok, string $message, int $code = 200): never {
    global $wantsJson;
    http_response_code($code);
    if ($wantsJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message]);
    } else {
        header('Location: /contact/?sent=' . ($ok ? '1' : '0') . '#enquiry', true, 303);
    }
    exit;
}

function field(string $key, int $max): string {
    $v = trim((string)($_POST[$key] ?? ''));
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    return mb_substr($v, 0, $max);
}

function oneLine(string $v): string {
    return trim(preg_replace('/[\r\n\t]+/', ' ', $v));   // blocks header injection
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(false, 'Please use the form on the contact page.', 405);
}

// Honeypot + timing trap for spam bots
if (field('website', 200) !== '') respond(true, 'Thank you! Your enquiry has been sent.');
$started = (int)($_POST['started'] ?? 0);
if ($started > 0 && (time() - intdiv($started, 1000)) < MIN_SECONDS) {
    respond(false, 'That was quick! Please wait a moment and try again.', 429);
}

// Simple per-IP rate limit (stored outside the web root, in the system temp dir)
$ip    = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$store = sys_get_temp_dir() . '/sriskanda_form_' . md5($ip) . '.json';
$hits  = is_file($store) ? (json_decode((string)@file_get_contents($store), true) ?: []) : [];
$hits  = array_values(array_filter($hits, fn($t) => $t > time() - 3600));
if (count($hits) >= MAX_PER_HOUR) {
    respond(false, 'Too many enquiries from this connection. Please call or WhatsApp us on +91 89807 24568.', 429);
}

// Validate
$name     = oneLine(field('name', 100));
$phone    = oneLine(field('phone', 22));
$email    = oneLine(field('email', 254));
$type     = oneLine(field('type', 80));
$location = oneLine(field('location', 160));
$message  = field('message', 3000);

$digits = preg_replace('/\D/', '', $phone);
if ($name === '')                                   respond(false, 'Please enter your name.', 422);
if (strlen($digits) < 7 || strlen($digits) > 15)    respond(false, 'Please enter a valid phone number.', 422);
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) respond(false, 'Please enter a valid email address.', 422);

// Build the email
$host   = SENDER_DOMAIN ?: preg_replace('/^www\./i', '', strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? 'localhost')[0]));
$host   = preg_replace('/[^a-z0-9.-]/', '', $host) ?: 'localhost';
$from   = $useSmtp ? $SMTP['username'] : SENDER_LOCAL . '@' . $host;

$subject = 'New project enquiry — ' . $name;
$body = "New enquiry from the website\n"
      . "------------------------------\n"
      . "Name:          $name\n"
      . "Phone:         $phone\n"
      . "Email:         " . ($email ?: '-') . "\n"
      . "Project type:  " . ($type ?: '-') . "\n"
      . "Location:      " . ($location ?: '-') . "\n\n"
      . "Message:\n" . ($message !== '' ? $message : '-') . "\n\n"
      . "------------------------------\n"
      . 'Sent ' . date('d M Y, h:i A') . " from $host (IP $ip)\n";

$headers = [
    'From: ' . '=?UTF-8?B?' . base64_encode(SITE_NAME) . '?=' . " <$from>",
    'Reply-To: ' . ($email !== '' ? $email : $from),
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Mailer: PHP/' . PHP_VERSION,
];

$encSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
if ($useSmtp) {
    $raw = implode("\r\n", array_merge([
        'Date: ' . date('r'),
        'To: ' . implode(', ', RECIPIENTS),
        'Subject: ' . $encSubject,
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . substr(strrchr($from, '@'), 1) . '>',
    ], $headers));
    $sent = smtp_send($SMTP, $from, RECIPIENTS, $raw, $body, $smtpError);
    if (!$sent) error_log('Contact form SMTP error: ' . $smtpError);
} else {
    // PHP mail() is a fallback; delivery still depends on the hosting mail
    // service and the domain's SPF/DKIM configuration.
    $headers[] = 'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $host . '>';
    $headers[] = 'Date: ' . date('r');
    $sent = @mail(implode(', ', RECIPIENTS), $encSubject, $body, implode("\r\n", $headers), '-f' . $from);
    if (!$sent) error_log('Contact form mail() failed');
}

if (!$sent) {
    respond(false, 'Sorry, your enquiry could not be sent right now. Please call or WhatsApp us on +91 89807 24568.', 500);
}

$hits[] = time();
@file_put_contents($store, json_encode($hits), LOCK_EX);
respond(true, 'Thank you! Your enquiry has been sent. Our team will get back to you shortly.');

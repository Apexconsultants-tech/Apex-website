<?php
declare(strict_types=1);

// Contact form handler for the static Astro site. Runs on
// HostGator's PHP, using the server's local mail transport (no SMTP
// credentials needed) since there's no Node server at runtime here.
//
// Enquiries go to inquiry@ (not the info@ address shown on the site's
// pages). The recipient, the From address and the -f envelope sender all
// use this same mailbox: a different, unverified sender on this domain
// risks failing SPF/DMARC checks and landing in spam. Reply-To is the
// visitor's own address, so replying from the inbox goes straight to them.
$toEmail = 'inquiry@apexconsultants.org';
$siteName = 'Apex Consulting Services';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

// Never print PHP warnings into the response: they'd corrupt the JSON the
// form script expects. They still go to the server's error log.
ini_set('display_errors', '0');

$GLOBALS['responded'] = false;

function respond(bool $success, string $message, int $status = 200): void {
    $GLOBALS['responded'] = true;
    http_response_code($status);
    echo json_encode(['success' => $success, 'message' => $message]);
    exit;
}

// If anything fatal happens before respond() is reached (a missing PHP
// extension, a host misconfiguration), still answer with JSON the form
// script understands instead of a blank or HTML 500 page.
register_shutdown_function(function (): void {
    if ($GLOBALS['responded']) {
        return;
    }
    $error = error_get_last();
    if ($error !== null) {
        error_log('[contact.php] Fatal: ' . $error['message'] . ' in ' . $error['file'] . ':' . $error['line']);
    }
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode([
        'success' => false,
        'message' => "Sorry, we couldn't send your enquiry right now. Please call or WhatsApp us directly.",
    ]);
});

// mbstring isn't guaranteed on every PHP build; fall back to a UTF-8 count.
function textLength(string $value): int {
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : (int) preg_match_all('/./us', $value);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(false, 'Invalid request method.', 405);
}

// Honeypot: real users never see or fill this hidden field (its name is
// deliberately meaningless so browser autofill leaves it alone; it used to
// be "company", which autofill filled in). Respond as if it succeeded so
// bots don't learn the field is being checked.
if (trim((string) ($_POST['apx_hp_check'] ?? '')) !== '') {
    respond(true, 'Thanks, our team will reach out shortly.');
}

// Single-line fields: strip tags, collapse any newlines (a legitimate name
// or email never contains one — this is also what prevents header
// injection via the Reply-To address below), and trim.
function sanitizeLine(string $value): string {
    $value = strip_tags($value);
    $value = str_replace(["\r", "\n"], ' ', $value);
    return trim($value);
}

// The message body is allowed to be multi-line; only strip tags.
function sanitizeText(string $value): string {
    $value = strip_tags($value);
    $value = str_replace("\r\n", "\n", $value);
    return trim($value);
}

$firstName = sanitizeLine((string) ($_POST['first_name'] ?? ''));
$lastName = sanitizeLine((string) ($_POST['last_name'] ?? ''));
$email = sanitizeLine((string) ($_POST['email'] ?? ''));
$mobile = sanitizeLine((string) ($_POST['mobile'] ?? ''));
$destination = sanitizeLine((string) ($_POST['destination'] ?? ''));
$message = sanitizeText((string) ($_POST['message'] ?? ''));
$consent = trim((string) ($_POST['consent'] ?? '')) !== '';

$errors = [];
if ($firstName === '' || textLength($firstName) > 100) {
    $errors[] = 'first name';
}
if ($lastName === '' || textLength($lastName) > 100) {
    $errors[] = 'last name';
}
if ($email === '' || textLength($email) > 255 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors[] = 'email address';
}
$mobileDigits = preg_replace('/\D/', '', $mobile) ?? '';
if ($mobile === '' || textLength($mobile) > 15 || strlen($mobileDigits) < 7) {
    $errors[] = 'mobile number';
}
if ($destination === '') {
    $errors[] = 'destination';
}
$messageLength = textLength($message);
if ($messageLength < 10 || $messageLength > 2000) {
    $errors[] = 'message';
}
if (!$consent) {
    $errors[] = 'consent';
}

if (count($errors) > 0) {
    respond(false, 'Please check the following: ' . implode(', ', $errors) . '.', 422);
}

$fullName = trim("$firstName $lastName");
$submittedAt = (new DateTime('now', new DateTimeZone('Asia/Karachi')))->format('d M Y, H:i');

$subject = "New Website Enquiry - $fullName";

$body = "New website enquiry\n\n"
    . "Name: $fullName\n"
    . "Email: $email\n"
    . "Mobile: $mobile\n"
    . "Preferred destination: $destination\n\n"
    . "Message:\n$message\n\n"
    . "Submitted $submittedAt (PKT) via apexconsultants.org/contact-us\n";

$mailHeaders = [
    "From: $siteName Website <$toEmail>",
    "Reply-To: $email",
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: PHP/' . phpversion(),
];

// UTF-8 safe subject (names can contain non-ASCII characters).
$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';

// "-f" sets the envelope sender to the same mailbox as From. Without it,
// HostGator's sendmail uses the cPanel account's default address, which
// fails SPF/DMARC alignment and is a common reason mail is silently dropped.
$sent = mail($toEmail, $encodedSubject, $body, implode("\r\n", $mailHeaders), '-f' . $toEmail);

if ($sent === true) {
    respond(true, 'Thanks, your enquiry has been sent. Our team will reach out shortly, usually within one business day.');
}

$mailError = error_get_last();
error_log('[contact.php] mail() failed' . ($mailError ? ': ' . $mailError['message'] : ''));
respond(false, "Sorry, we couldn't send your enquiry right now. Please try again in a few minutes, or call or WhatsApp us directly.", 500);

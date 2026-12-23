<?php
/*
 * Contact form email settings — fill in after creating the mailbox in
 * hPanel → Emails (e.g. no-reply@sriskandagroup.in).
 * This file is PHP, so its contents are never shown to visitors.
 */
return [
    'host'     => 'smtp.hostinger.com',
    'port'     => 465,
    'secure'   => 'ssl',                           // 'ssl' for 465, 'tls' for 587
    'username' => 'no-reply@sriskandagroup.in',    // the full mailbox address
    'password' => 'PUT-YOUR-MAILBOX-PASSWORD-HERE',
];

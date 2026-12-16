import type { Metadata } from 'next';
import styles from '../legal.module.css';

export const metadata: Metadata = {
  title: 'Privacy Policy | Desi Bethak',
  description: 'Learn how Desi Bethak collects, uses and protects personal information.'
};

export default function PrivacyPage() {
  return <main className={styles.page}><article className={styles.content}>
    <div className={styles.eyebrow}>DESI BETHAK · CUSTOMER INFORMATION</div>
    <h1>Privacy Policy</h1>
    <p className={styles.updated}>Last updated: December 14, 2026</p>
    <p>Desi Bethak respects your privacy. This policy explains what information we collect, how we use it, and the choices available to you when you use our website, create an account or place an order.</p>
    <h2>1. Information We Collect</h2>
    <ul>
      <li>Account information such as your name, mobile number and email address.</li>
      <li>Authentication information, including password hashes, email verification records and account session information.</li>
      <li>When you use Google Sign-In, we receive your Google account identifier, name, email address and email verification status.</li>
      <li>Order information such as items ordered, quantities, order value, fulfilment preference, delivery address and selected payment method.</li>
      <li>Information you provide when contacting us about an order or account.</li>
      <li>Technical information needed to operate and secure the website, such as browser and session information.</li>
    </ul>
    <h2>2. How We Use Information</h2>
    <p>We use this information to create and manage customer accounts, authenticate users, verify email addresses, process orders, arrange pickup or delivery, maintain order history, respond to support requests and protect the website against misuse.</p>
    <h2>3. Google Sign-In and Google User Data</h2>
    <p>If you choose Google Sign-In, Google provides us with the account information required to authenticate you. We use your Google account identifier to recognize your account and your verified email address and name to create or maintain your customer profile.</p>
    <p>We use Google user data only for sign-in, account creation and related account functionality. We do not sell Google user data or use it for advertising. We do not share it with third parties except service providers needed to operate the service, when required by law, or with your direction.</p>
    <p>Our use and transfer of information received from Google APIs complies with the Google API Services User Data Policy, including its Limited Use requirements.</p>
    <h2>4. Storage and Service Providers</h2>
    <p>Customer and order information is stored in our application database. We use service providers for website hosting, database operation, authentication and email delivery. These providers process information as needed to provide their services and are subject to their applicable terms and privacy practices.</p>
    <h2>5. Cookies and Sessions</h2>
    <p>We use session cookies to keep customers signed in and support account security. Disabling cookies may prevent account features from working correctly.</p>
    <h2>6. Payments</h2>
    <p>We record the payment method selected for an order and relevant order payment status. Do not send card numbers, passwords or other sensitive payment credentials through customer support messages.</p>
    <h2>7. Sharing and Disclosure</h2>
    <p>We do not sell personal information. Information may be processed by service providers supporting the website and orders, or disclosed when required by law, to protect rights and safety, or to address fraud and security issues.</p>
    <h2>8. Retention and Your Choices</h2>
    <p>We retain information for as long as reasonably necessary to operate customer accounts, fulfil orders, maintain business records, resolve disputes and meet legal obligations. You may request access, correction or deletion of your personal information by contacting us. Some records may need to be retained where legally or operationally necessary.</p>
    <h2>9. Security</h2>
    <p>We use reasonable technical and organizational measures intended to protect information. No internet transmission or storage system can be guaranteed completely secure.</p>
    <h2>10. Children</h2>
    <p>Our website is intended for people able to place orders and create accounts under applicable law. We do not knowingly seek to collect personal information from children without appropriate authorization.</p>
    <h2>11. Changes to This Policy</h2>
    <p>We may update this policy when our services or practices change. The latest version will be published on this page with its updated date.</p>
    <h2>12. Contact</h2>
    <p>For privacy questions or requests, contact <a href="mailto:thedesibethak@gmail.com">thedesibethak@gmail.com</a>.</p>
  </article></main>;
}

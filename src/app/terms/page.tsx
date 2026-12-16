import type { Metadata } from 'next';
import styles from '../legal.module.css';

export const metadata: Metadata = {
  title: 'Terms of Service | Desi Bethak',
  description: 'Terms governing the use of the Desi Bethak website and ordering service.'
};

export default function TermsPage() {
  return <main className={styles.page}><article className={styles.content}>
    <div className={styles.eyebrow}>DESI BETHAK · WEBSITE TERMS</div>
    <h1>Terms of Service</h1>
    <p className={styles.updated}>Last updated: December 14, 2026</p>
    <p>These terms govern your use of the Desi Bethak website and its customer account and ordering features. By using the website, you agree to these terms.</p>
    <h2>1. Website Use</h2>
    <p>You agree to provide accurate information, use the website lawfully and not attempt to disrupt, misuse or gain unauthorized access to our services or systems.</p>
    <h2>2. Customer Accounts</h2>
    <p>You are responsible for maintaining the confidentiality of your sign-in credentials and for activity carried out through your account. Contact us promptly if you believe your account has been accessed without authorization.</p>
    <h2>3. Orders and Availability</h2>
    <p>Product descriptions, prices and availability are subject to change. Items are subject to availability and an order may require confirmation by Desi Bethak before fulfilment. The details shown during checkout and in the order confirmation should be reviewed carefully.</p>
    <h2>4. Pricing and Payments</h2>
    <p>Prices are displayed in Indian Rupees unless stated otherwise. Applicable charges and the selected payment method are shown during checkout. Available payment methods may change. An order is not considered paid merely because it has been submitted.</p>
    <h2>5. Pickup and Delivery</h2>
    <p>Available fulfilment options depend on the service offered at the time of ordering. Customers must provide accurate contact and delivery details. Preparation and delivery estimates are indicative and may change due to availability or operational conditions.</p>
    <h2>6. Changes and Cancellations</h2>
    <p>Requests to change or cancel an order should be made promptly through our support contact. Whether a change or cancellation can be accepted depends on the order's preparation and fulfilment status and applicable law.</p>
    <h2>7. Food and Product Information</h2>
    <p>Please contact us before ordering if you have questions about ingredients or allergens. We will provide information available to us, but customers should not assume that food is free from a particular allergen unless this has been expressly confirmed.</p>
    <h2>8. Intellectual Property</h2>
    <p>Website content, branding, text, graphics and other materials belong to Desi Bethak or their respective rights holders. They may not be copied or commercially reused without permission, except as permitted by law.</p>
    <h2>9. Service Availability</h2>
    <p>We may update, suspend or discontinue website features when necessary for maintenance, security or operational reasons. We do not guarantee uninterrupted availability.</p>
    <h2>10. Limitation</h2>
    <p>Nothing in these terms excludes rights or remedies that cannot be excluded under applicable law. To the extent permitted by law, Desi Bethak is not responsible for indirect losses arising from the use or temporary unavailability of the website.</p>
    <h2>11. Changes to These Terms</h2>
    <p>We may revise these terms from time to time. The latest version will be published on this page with its updated date.</p>
    <h2>12. Contact</h2>
    <p>For questions about these terms or an order, contact <a href="mailto:thedesibethak@gmail.com">thedesibethak@gmail.com</a>.</p>
  </article></main>;
}

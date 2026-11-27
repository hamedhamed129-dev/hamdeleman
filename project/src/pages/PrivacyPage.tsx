import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';

export function PrivacyPage() {
  return (
    <AuthLayout
      title="Privacy Policy"
      subtitle="Hamdel Man"
      footer={
        <Link to="/signup">Back to Sign Up</Link>
      }
    >
      <div className="stack" style={{ textAlign: 'left', lineHeight: 1.9, fontSize: '0.95rem' }}>
        <p><strong>Effective Date:</strong> 1 December 2024</p>
        <p><strong>Last Updated:</strong> 11 November 2026</p>

        <p>
          Welcome to Hamdel Man. This Privacy Policy explains how we collect, use, store, and protect your personal information. 
          By using this service, you agree to the terms of this policy.
        </p>

        <h3>1. Introduction and Purpose</h3>
        <p>
          The data controller responsible for your personal data is Hamdel Man.  
          For any privacy-related questions, please contact us via our support email.
        </p>
        <p>
          This policy is designed in accordance with the General Data Protection Regulation (GDPR) and other applicable data protection laws. 
          As a small project, we are not currently required to appoint a Data Protection Officer, but we are committed to protecting your data.
        </p>

        <h3>2. Types of Data Collected</h3>
        <p><strong>2.1 Information Provided by Users</strong></p>
        <ul>
          <li>Account information: email address and password (passwords are stored in encrypted form and are not visible)</li>
          <li>Profile information: display name, age, gender, approximate location, interests, and bio</li>
          <li>Profile photos</li>
          <li>Messages and interactions within the app</li>
        </ul>
        <p><strong>2.2 Automatically Collected Data</strong></p>
        <ul>
          <li>Device and usage information: IP address, browser type, operating system, and usage statistics</li>
        </ul>

        <h3>3. Purpose of Data Collection</h3>
        <ul>
          <li>Creating and maintaining user accounts</li>
          <li>Matching and introducing users to each other</li>
          <li>Enabling communication between users</li>
          <li>Providing customer support</li>
          <li>Ensuring security and preventing abuse</li>
          <li>Improving the service</li>
        </ul>

        <h3>4. Legal Basis for Processing</h3>
        <ul>
          <li><strong>Contractual necessity:</strong> To create accounts, display profiles, and provide core services</li>
          <li><strong>Consent:</strong> For processing certain profile information and photos</li>
          <li><strong>Legitimate interests:</strong> For security, fraud prevention, and service improvement</li>
          <li><strong>Legal obligations:</strong> When required by law</li>
        </ul>

        <h3>5. Data Sharing and Disclosure</h3>
        <p>We do not sell your data. We may share data with the following service providers:</p>
        <ul>
          <li><strong>Supabase:</strong> For database hosting, authentication, and file storage</li>
          <li>Infrastructure and hosting providers when necessary</li>
        </ul>
        <p>These providers act only according to our instructions and in compliance with data protection laws.</p>

        <h3>6. User Rights</h3>
        <p>Under the GDPR, you have the right to:</p>
        <ul>
          <li>Access your personal data</li>
          <li>Request correction of inaccurate data</li>
          <li>Request deletion of your data</li>
          <li>Request restriction of processing</li>
          <li>Receive your data in a portable format</li>
          <li>Object to processing based on legitimate interests</li>
          <li>Withdraw your consent</li>
        </ul>
        <p>To exercise these rights, please contact us via our support email.</p>

        <h3>7. Data Retention</h3>
        <p>
          We retain your account data for as long as your account is active. After account deletion, data will be deleted or anonymized within 30 days, 
          unless a longer retention period is required by law.
        </p>

        <h3>8. Security Measures</h3>
        <p>
          We use encryption, access controls, and appropriate technical and organizational measures to protect your data. 
          Communications are secured using standard protocols.
        </p>

        <h3>9. Data Breach Notification</h3>
        <p>
          In the event of a data breach that poses a high risk to your rights, we will notify you without undue delay.
        </p>

        <h3>10. Children’s Privacy</h3>
        <p>
          This service is intended only for individuals aged 18 and older. We do not knowingly collect data from anyone under 18. 
          If we become aware of such data, the account and associated data will be deleted.
        </p>

        <h3>11. International Data Transfers</h3>
        <p>
          Some of the services we use (such as Supabase) may process data outside the European Economic Area. 
          In such cases, appropriate legal safeguards are used to protect your data.
        </p>

        <h3>12. Changes to This Policy</h3>
        <p>
          We may update this policy from time to time. The new version will be published on this page and the update date will be changed.
        </p>

        <h3>13. Contact Information</h3>
        <p>
          For any questions or requests regarding this policy or your personal data, please contact us via our support email.
        </p>
      </div>
    </AuthLayout>
  );
}
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';

export function TermsPage() {
  return (
    <AuthLayout
      title="Terms of Service"
      subtitle="Hamdel Man"
      footer={
        <Link to="/signup">Back to Sign Up</Link>
      }
    >
      <div className="stack" style={{ textAlign: 'left', lineHeight: 1.9, fontSize: '0.95rem' }}>
        <p><strong>Effective Date:</strong> 1 December 2024</p>
        <p><strong>Last Updated:</strong> 11 November 2026</p>

        <p>
          Welcome to Hamdel Man. By registering or using this service, you agree to the following terms. 
          Please read these terms carefully. If you do not agree with them, do not use the service.
        </p>

        <p><strong>Important Notice:</strong> Hamdel Man does not conduct criminal background checks on its users.</p>

        <h3>1. Introduction</h3>
        <p>
          Hamdel Man is a dating platform for individuals aged 18 and older. The service allows users to create profiles, 
          connect with others, and meet based on shared interests.
        </p>

        <h3>2. Agreement to the Terms</h3>
        <p>
          By creating an account or using Hamdel Man, you agree to these Terms of Service and our Privacy Policy. 
          These documents constitute the entire agreement between you and Hamdel Man.
        </p>

        <h3>3. Contract Formation</h3>
        <p>
          The contractual relationship is established upon successful account registration. Registration is free. 
          Each person is allowed only one account. The service is available only to individuals aged 18 and older.
        </p>

        <h3>4. Hamdel Man Services</h3>
        <p>
          The service includes creating profiles, viewing other profiles, liking, and sending messages. 
          We reserve the right to modify or update features at any time. 
          The service may occasionally be temporarily unavailable due to maintenance or updates.
        </p>

        <h3>5. Account Deletion</h3>
        <p>
          You may delete your account at any time. After deletion, associated data will be deleted or anonymized in accordance with our Privacy Policy.
        </p>

        <h3>6. Guidelines and Prohibited Conduct</h3>
        <p>To maintain a safe and respectful environment, the following are prohibited:</p>
        <ul>
          <li>Use by individuals under 18 or publishing content involving individuals under 18</li>
          <li>Pornographic, nude, or sexualized content</li>
          <li>Hate speech, insults, threats, or violent content</li>
          <li>Fraud, spam, advertising, or soliciting money</li>
          <li>Impersonation or providing false information</li>
          <li>Harassment, stalking, or abuse of others</li>
          <li>Sharing others’ personal information without consent</li>
        </ul>
        <p>Violation of these rules may result in temporary or permanent account suspension.</p>

        <h3>7. User Obligations</h3>
        <ul>
          <li>Information provided must be truthful and accurate.</li>
          <li>You are responsible for keeping your account and password secure.</li>
          <li>You are responsible for the content you publish.</li>
          <li>You must treat others with respect.</li>
        </ul>

        <h3>8. Liabilities</h3>
        <p>
          Hamdel Man is not responsible for content posted by users unless we become aware of its illegality. 
          Responsibility for interactions and meetings outside the platform lies with the users themselves.
        </p>

        <h3>9. Changes to the Terms</h3>
        <p>
          We may update these terms. The new version will be published on this page. 
          Continued use of the service after changes constitutes acceptance of the new terms.
        </p>

        <h3>10. Governing Law</h3>
        <p>
          These terms are governed by generally applicable laws. In the event of a dispute, we will attempt to resolve the matter amicably.
        </p>
      </div>
    </AuthLayout>
  );
}
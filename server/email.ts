import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  throw new Error("SENDGRID_API_KEY environment variable must be set");
}

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

type PersonalityResults = {
  openness: number;
  conscientiousness: number;
  extraversion: number;
  agreeableness: number;
  neuroticism: number;
};

export async function sendTestEmail(to: string, results?: PersonalityResults): Promise<boolean> {
  try {
    const subject = results ? 'Your Personality Test Results' : 'Email Notification Test';
    const text = results 
      ? `Here are your Big Five personality results:\n\n` +
        `Openness: ${Math.round(results.openness * 100)}%\n` +
        `Conscientiousness: ${Math.round(results.conscientiousness * 100)}%\n` +
        `Extraversion: ${Math.round(results.extraversion * 100)}%\n` +
        `Agreeableness: ${Math.round(results.agreeableness * 100)}%\n` +
        `Neuroticism: ${Math.round(results.neuroticism * 100)}%`
      : 'This is a test email from your Personality Insights platform. If you received this, email notifications are working correctly!';

    await mailService.send({
      to,
      from: to, // Using the same email address as both sender and recipient for testing
      subject,
      text,
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}
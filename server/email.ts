import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  throw new Error("SENDGRID_API_KEY environment variable must be set");
}

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

export async function sendPasswordResetEmail(to: string, resetToken: string): Promise<boolean> {
  try {
    const resetLink = `https://${process.env.REPL_SLUG}.replit.dev/reset-password?token=${resetToken}`;

    await mailService.send({
      to,
      from: to, // Using the same email address as both sender and recipient for testing
      subject: 'Password Reset Request',
      text: `Click the following link to reset your password: ${resetLink}\n\nThis link will expire in 1 hour.`,
      html: `
        <h2>Password Reset Request</h2>
        <p>Click the following link to reset your password:</p>
        <p><a href="${resetLink}">${resetLink}</a></p>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this password reset, please ignore this email.</p>
      `,
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export async function sendTestEmail(to: string, testType: string, results: any, analysis: any): Promise<boolean> {
  try {
    // Format trait scores
    const traitScores = Object.entries(results || {})
      .map(([trait, value]) => {
        if (typeof value === 'number' && value <= 1) {
          return `${trait}: ${Math.round(value * 100)}%`;
        } else if (typeof value === 'string' || typeof value === 'number') {
          return `${trait}: ${value}`;
        }
        return null;
      })
      .filter(Boolean)
      .join('\n');

    const html = `
      <h2>${testType} Assessment Results</h2>

      <h3>Summary</h3>
      <p>${analysis?.overallSummary || 'No summary available'}</p>

      <h3>Detailed Analysis</h3>
      <p>${analysis?.explanation || 'No detailed analysis available'}</p>

      <h3>Trait Scores</h3>
      <pre>${traitScores || 'No trait scores available'}</pre>

      <h3>Supporting Evidence</h3>
      <ul>
        ${(analysis?.evidenceQuotes || []).map(quote => `<li>"${quote}"</li>`).join('\n')}
      </ul>

      <h3>Trait-by-Trait Analysis</h3>
      ${Object.entries(analysis?.traitAnalysis || {})
        .map(([trait, analysis]) => `
          <h4>${trait}</h4>
          <p>${analysis}</p>
        `)
        .join('\n')}
    `;

    await mailService.send({
      to,
      from: to, // Using the same email address as both sender and recipient for testing
      subject: `Your ${testType} Assessment Results`,
      text: `
        ${testType} Assessment Results

        Summary:
        ${analysis?.overallSummary || 'No summary available'}

        Trait Scores:
        ${traitScores || 'No trait scores available'}

        Supporting Evidence:
        ${(analysis?.evidenceQuotes || []).join('\n')}

        Detailed Analysis:
        ${analysis?.explanation || 'No detailed analysis available'}
      `,
      html,
    });
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}
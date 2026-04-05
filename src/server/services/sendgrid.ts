import sgMail from "@sendgrid/mail";

function getApiKey(): string {
	const key = process.env.SENDGRID_API_KEY;
	if (!key) {
		throw new Error("SENDGRID_API_KEY is not set");
	}
	return key;
}

export async function sendInvitation({
	email,
	name,
	invitedBy,
	familyName,
	loginLink,
}: {
	email: string;
	name: string;
	invitedBy: string;
	familyName: string;
	loginLink: string;
}): Promise<void> {
	sgMail.setApiKey(getApiKey());

	const msg = {
		to: email,
		from: "no-reply@yourfamilysaga.com",
		subject: `Share your stories with ${familyName}`,
		text: `Hey ${name}, ${invitedBy} has added you to ${familyName} on Saga, where you are invited to share your stories.\n\nClick the link to log in: ${loginLink}`,
		html: `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Saga</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #faf6f1;">
    <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
            <td align="center" style="padding: 40px 0;">
                <table role="presentation" style="width: 600px; max-width: 100%; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(139, 69, 19, 0.1);">
                    <tr>
                        <td style="padding: 40px 40px 20px; text-align: center; background-color: #f5f0e6; border-radius: 12px 12px 0 0;">
                            <h1 style="margin: 0; color: #8b4513; font-size: 36px; font-weight: 700; letter-spacing: -0.02em; font-family: 'Playfair Display', Georgia, serif;">Saga</h1>
                            <p style="margin: 10px 0 0; color: #7d6b5d; font-size: 16px;">Your Story, Told Together</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px 40px 40px;">
                            <h2 style="margin: 0 0 20px; color: #2c1810; font-size: 26px; font-weight: 600; font-family: 'Playfair Display', Georgia, serif;">Hey ${name}!</h2>
                            <p style="margin: 0 0 20px; color: #5c4033; font-size: 16px; line-height: 1.6;">
                                ${invitedBy} has added you to <strong style="color: #8b4513;">${familyName}</strong> on Saga, where you are invited to share your stories.
                            </p>
                            <p style="margin: 0 0 30px; color: #5c4033; font-size: 16px; line-height: 1.6;">
                                Saga is where families come together to share their stories, preserve memories, and create a lasting legacy for generations to come.
                            </p>
                            <table role="presentation" style="margin: 0 auto;">
                                <tr>
                                    <td style="text-align: center;">
                                        <a href="${loginLink}" style="display: inline-block; padding: 14px 32px; background-color: #8b4513; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 600; border-radius: 8px;">
                                            Start Sharing Your Story
                                        </a>
                                    </td>
                                </tr>
                            </table>
                            <p style="margin: 30px 0 0; color: #7d6b5d; font-size: 14px; line-height: 1.6; text-align: center;">
                                Ready to contribute? Click the button above or visit:<br>
                                <a href="${loginLink}" style="color: #8b4513; text-decoration: none;">${loginLink}</a>
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px 40px; background-color: #f8f5f1; border-radius: 0 0 12px 12px; border-top: 1px solid #e5ddd6;">
                            <p style="margin: 0; color: #a69b8f; font-size: 12px; text-align: center;">
                                This invitation was sent to ${email}
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`,
	};

	await sgMail.send(msg);
}

export async function sendVerificationCode(
	email: string,
	code: string,
): Promise<void> {
	sgMail.setApiKey(getApiKey());

	const msg = {
		to: email,
		from: "no-reply@yourfamilysaga.com",
		subject: `Your Saga Login Code: ${code}`,
		text: `Enter your login code ${code} at: https://www.yourfamilysaga.com. It will expire in 10 minutes.\n\nIf you did not request a code, ignore this email.`,
		html: `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Your Saga Login Code</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #faf6f1;">
    <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
            <td align="center" style="padding: 40px 0;">
                <table role="presentation" style="width: 600px; max-width: 100%; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(139, 69, 19, 0.1);">
                    <tr>
                        <td style="padding: 40px 40px 20px; text-align: center; background-color: #f5f0e6; border-radius: 12px 12px 0 0;">
                            <h1 style="margin: 0; color: #8b4513; font-size: 36px; font-weight: 700; letter-spacing: -0.02em; font-family: 'Playfair Display', Georgia, serif;">Saga</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px 40px 40px;">
                            <h2 style="margin: 0 0 20px; color: #2c1810; font-size: 26px; font-weight: 600; text-align: center; font-family: 'Playfair Display', Georgia, serif;">Your Login Code</h2>
                            <p style="margin: 0 0 30px; color: #5c4033; font-size: 16px; line-height: 1.6; text-align: center;">
                                Use this code to securely log in to your Saga account:
                            </p>
                            <div style="background-color: #f8f5f1; border: 2px solid #d4c4b7; border-radius: 8px; padding: 20px; text-align: center; margin: 0 0 30px;">
                                <span style="font-size: 32px; font-weight: 700; color: #8b4513; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                    ${code}
                                </span>
                            </div>
                            <div style="background-color: #f5f0e6; border: 1px solid #d4c4b7; border-radius: 6px; padding: 12px 16px; margin: 0 0 20px;">
                                <p style="margin: 0; color: #5c4033; font-size: 14px; line-height: 1.5;">
                                    This code will expire in <strong style="color: #8b4513;">10 minutes</strong>
                                </p>
                            </div>
                            <p style="margin: 0; color: #7d6b5d; font-size: 14px; line-height: 1.6; text-align: center;">
                                If you didn't request this code, please ignore this email.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px 40px; background-color: #f8f5f1; border-radius: 0 0 12px 12px; border-top: 1px solid #e5ddd6;">
                            <p style="margin: 0; color: #a69b8f; font-size: 12px; text-align: center;">
                                This verification code was sent to ${email}
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`,
	};

	await sgMail.send(msg);
}

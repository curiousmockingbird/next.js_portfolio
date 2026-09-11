// import { NextApiRequest, NextApiResponse } from 'next';
import nodemailer from 'nodemailer';
import { NextResponse } from "next/server";
import { ContactBodyError, contactSchema, readContactBody } from '@/lib/contact-input';
import {
    CONTACT_RATE_LIMIT,
    consumeContactSubmission,
    getContactClientKey,
} from '@/lib/contact-rate-limit';


export async function POST(request: Request) {
    if (request.method !== "POST") {
        return new Response(null, { status: 404, statusText: "Not Found" });
    }

    try {
        const result = contactSchema.safeParse(await readContactBody(request));
        if (!result.success) {
            return NextResponse.json({ error: 'Invalid contact form data.' }, { status: 422 });
        }
        const { name, email, message } = result.data;

        // A submission consumes quota only after it passes request validation.
        const rateLimit = consumeContactSubmission(getContactClientKey(request));
        if (!rateLimit.allowed) {
            return NextResponse.json(
                { error: 'Too many contact submissions. Please try again later.' },
                {
                    status: 429,
                    headers: {
                        'Retry-After': String(rateLimit.retryAfterSeconds),
                        'RateLimit-Limit': String(CONTACT_RATE_LIMIT),
                        'RateLimit-Remaining': '0',
                        'RateLimit-Reset': String(Math.ceil(rateLimit.resetAt / 1000)),
                    },
                },
            );
        }

        // Only validated input may reach email processing.
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT),
            secure: false, // Use TLS
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

            // Send email from contact form to my server
            await transporter.sendMail({
                from: process.env.EMAIL_USER,  // My SMTP2GO verified email
                to: process.env.EMAIL_USER,  // My email
                subject: `New Message from ${name}`,
                text: message,
                html: `
            <p>Name: ${name}</p> 
            <p>Email: ${email}</p> 
            <p>Message: ${message} </p>
            `,
            });

            // Send confirmation email to user
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: 'Email Confirmation',
                text: 'Thank you for your interest in my work. This is a confirmation that I received your message and that I will get in contact with you soon. Saludos!',
            });

    
        return NextResponse.json({status:200});
    } catch (error: unknown) {
        if (error instanceof ContactBodyError) {
            return NextResponse.json({ error: error.message }, { status: error.status });
        }
        // Retain diagnostics on the server; never echo backend exceptions to clients.
        console.error('Contact email processing failed', error);
        return NextResponse.json(
            { error: 'Unable to send your message. Please try again later.' },
            { status: 500 },
        );
    }
}



// export default async function ContactAPI(req, res) {
//         const { name, email, message } = req.body;

//         // Create a transporter
//         const transporter = nodemailer.createTransport({
//             host: process.env.SMTP_HOST,
//             port: Number(process.env.SMTP_PORT),
//             secure: false, // Use TLS
//             auth: {
//                 user: process.env.SMTP_USER ,
//                 pass: process.env.SMTP_PASS ,
//             },
//         });


//         // Send email
//         try {
//             // Set email data
//             const mailOptions = await transporter.sendMail({
//             from: email,  // Sender's email
//             replyTo: email,
//             to: process.env.EMAIL_USER ,  // My email
//             subject: `New Message from ${name}`,
//             text: message,
//             html:`
//             <p>Name: ${name}</p> 
//             <p>Email: ${email}</p> 
//             <p>Message: ${message} </p>
//             `,
//         });

//         console.log('Message sent', mailOptions.messageId );

//             res.status(200).json({ message: "Email sent successfully" });
//         } catch (error) {
//             console.log(error);
//             res.status(500).json({ message: "Error sending email", error });
//         }
// }

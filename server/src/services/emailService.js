const dns = require('dns');
const nodemailer = require('nodemailer');

dns.setDefaultResultOrder('ipv4first');

// Ask Google's and Cloudflare's DNS directly, ignoring the laptop's DNS settings
const resolver = new dns.promises.Resolver();
resolver.setServers(['8.8.8.8', '1.1.1.1']);

let cachedIp;
async function gmailIp() {
     if (cachedIp) return cachedIp;
     try {
          [cachedIp] = await resolver.resolve4('smtp.gmail.com');
     } catch {
          cachedIp = (await dns.promises.lookup('smtp.gmail.com', { family: 4 })).address;
     }
     return cachedIp;
}

exports.sendOtpEmail = async (to, code) => {
     try {
          const transporter = nodemailer.createTransport({
               host: await gmailIp(),                    // connect by IP, so nodemailer needs no lookup
               port: 465,
               secure: true,
               tls: { servername: 'smtp.gmail.com' },    // keeps the certificate check valid
               auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
               connectionTimeout: 15000,
               greetingTimeout: 15000,
               socketTimeout: 20000,
          });
          await transporter.sendMail({
               from: `"StageWay" <${process.env.EMAIL_USER}>`,
               to,
               subject: 'Your StageWay verification code',
               text: `Your StageWay verification code is ${code}. It expires in 5 minutes. If you did not request this, ignore this email.`,
          });
     } catch (err) {
          console.error('Email failed:', err.message);
          console.log(`OTP for ${to}: ${code}`); // fallback so the demo never gets stuck
     }
};
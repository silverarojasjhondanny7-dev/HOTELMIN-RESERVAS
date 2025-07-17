// src/pages/api/payment/session.js
import { createSessionToken } from '../../../controller/paymentController';

export default async function handler(req, res) {
    if (req.method === 'POST') {
        await createSessionToken(req, res);
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
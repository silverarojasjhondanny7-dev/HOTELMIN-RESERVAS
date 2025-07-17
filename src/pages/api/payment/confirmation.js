// src/pages/api/payment/confirmation.js
import { confirmPayment } from '../../../controller/paymentController';

export default async function handler(req, res) {
    if (req.method === 'POST') {
        await confirmPayment(req, res);
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
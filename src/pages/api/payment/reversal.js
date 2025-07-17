// src/pages/api/payment/reversal.js
import { reversalPayment } from '../../../controller/paymentController';

export default async function handler(req, res) {
    if (req.method === 'POST') {
        await reversalPayment(req, res);
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
// src/pages/api/payment/refund.js
import { refundPayment } from '../../../controller/paymentController';

export default async function handler(req, res) {
    if (req.method === 'POST') {
        await refundPayment(req, res);
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
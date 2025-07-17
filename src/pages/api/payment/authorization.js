// src/pages/api/payment/authorization.js
import { authorizePayment } from '../../../controller/paymentController';

export default async function handler(req, res) {
    if (req.method === 'POST') {
        await authorizePayment(req, res);
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
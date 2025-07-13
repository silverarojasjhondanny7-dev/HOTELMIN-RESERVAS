// src/pages/api/payment/refund-query.js
import { queryRefund } from '../../../controller/paymentController';

export default async function handler(req, res) {
    if (req.method === 'POST') {
        await queryRefund(req, res);
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
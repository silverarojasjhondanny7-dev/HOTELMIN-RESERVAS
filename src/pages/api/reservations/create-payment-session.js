// src/pages/api/reservations/create-payment-session.js
import { createPaymentSession } from '@/controller/reservationController.js';

export default async function handler(req, res) {
    if (req.method === 'POST') {
        await createPaymentSession(req, res);
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
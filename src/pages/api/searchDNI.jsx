export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ success: false, message: 'Método no permitido' });
    }

    const { dni } = req.body;

    if (!dni || dni.length !== 8 || !/^\d+$/.test(dni)) {
        return res.status(400).json({ 
        success: false, 
        message: 'El DNI debe tener 8 dígitos numéricos' 
        });
    }

    try {
        const apiToken = process.env.APIPERU_API_TOKEN;

        if (!apiToken) {
        return res.status(500).json({ 
            success: false, 
            message: 'Error de configuración del servidor (API_TOKEN no encontrado)' 
        });
        }
        const response = await fetch(`https://apiperu.dev/api/dni/${dni}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        }
        });

        const data = await response.json();

        if (data.success) {
        return res.status(200).json({
            success: true,
            data: {
            nombres: data.data.nombres,
            apellido_paterno: data.data.apellido_paterno,
            apellido_materno: data.data.apellido_materno
            }
        });
        } else {
        return res.status(404).json({
            success: false,
            message: data.message || 'No se encontraron datos para este DNI'
        });
        }
    } catch (error) {
        console.error('Error al consultar API de APIPERU:', error);
        return res.status(500).json({
        success: false,
        message: 'Error al consultar la API de RENIEC'
        });
    }
}
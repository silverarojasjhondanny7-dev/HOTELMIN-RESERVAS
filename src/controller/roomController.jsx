// src/controllers/roomController.js
import Room from '@/models/Room.jsx';

export const getAvailableRooms = async (req, res) => {
  try {
    const result = await Room.getAllAvailableRooms();
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Error en getAvailableRooms:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener las habitaciones' 
    });
  }
};

export const getAllRooms = async (req, res) => {
  try {
    const result = await Room.getAllRooms();
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Error en getAllRooms:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener todas las habitaciones' 
    });
  }
};

export const getRoomDetails = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    if (!roomId) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID de habitación requerido' 
      });
    }
    
    const result = await Room.getRoomById(roomId);
    
    if (!result.success) {
      return res.status(404).json(result);
    }
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Error en getRoomDetails:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener los detalles de la habitación' 
    });
  }
};

export const getRoomById = async (req, res) => {
  try {
    const { id } = req.query; 
    
    if (!id) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID de habitación requerido' 
      });
    }
    
    const result = await Room.getRoomById(id);
    
    if (!result.success) {
      return res.status(404).json(result);
    }
    
    res.status(200).json(result);
  } catch (error) {
    console.error('Error en getRoomById:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener la habitación' 
    });
  }
};
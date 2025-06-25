import React, { useState, useRef, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faComments, 
  faTimes, 
  faRobot, 
  faUser, 
  faSpinner, 
  faPaperPlane 
} from '@fortawesome/free-solid-svg-icons';

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "¡Hola! Soy HotelBot 🏨 ¿En qué puedo ayudarte hoy? Puedo informarte sobre nuestras habitaciones, precios, disponibilidad y servicios.",
      sender: 'bot',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage.trim(),
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const conversationHistory = messages.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text
      }));

      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage.text,
          conversationHistory
        })
      });

      const data = await response.json();

      if (data.success) {
        const botMessage = {
          id: Date.now() + 1,
          text: data.message,
          sender: 'bot',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
      } else {
        throw new Error(data.message || 'Error en la respuesta');
      }
    } catch (error) {
      console.error('Error enviando mensaje:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: 'Lo siento, ocurrió un error. Por favor, intenta nuevamente.',
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('es-PE', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const quickQuestions = [
    "¿Qué tipos de habitaciones tienen?",
    "¿Cuáles son los precios?",
    "¿Hay habitaciones disponibles?",
    "¿Qué servicios ofrecen?",
    "¿Cómo puedo hacer una reserva?"
  ];

  const handleQuickQuestion = (question) => {
    setInputMessage(question);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <>
      {/* Estilos CSS inline para el chatbot */}
      <style jsx>{`
        .chatbot-container {
          position: fixed;
          bottom: 20px;
          right: 20px;
          z-index: 1050;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }

        .chat-toggle-btn {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: linear-gradient(135deg, #007bff, #0056b3);
          border: none;
          color: white;
          box-shadow: 0 4px 20px rgba(0, 123, 255, 0.4);
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          position: relative;
          overflow: hidden;
        }

        .chat-toggle-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 25px rgba(0, 123, 255, 0.6);
          background: linear-gradient(135deg, #0056b3, #004085);
        }

        .chat-toggle-btn:active {
          transform: translateY(0);
        }

        .chat-toggle-btn::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0;
          height: 0;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          transition: width 0.3s, height 0.3s;
        }

        .chat-toggle-btn:hover::before {
          width: 100%;
          height: 100%;
        }

        .chat-window {
          position: fixed;
          bottom: 90px;
          right: 20px;
          width: 380px;
          height: 500px;
          background: white;
          border-radius: 15px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transform-origin: bottom right;
          transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
          border: 1px solid #e9ecef;
        }

        .chat-window.open {
          transform: scale(1);
          opacity: 1;
          visibility: visible;
        }

        .chat-window.closed {
          transform: scale(0);
          opacity: 0;
          visibility: hidden;
        }

        .chat-header {
          background: linear-gradient(135deg, #007bff, #0056b3);
          color: white;
          padding: 20px;
          border-radius: 15px 15px 0 0;
          position: relative;
          overflow: hidden;
        }

        .chat-header::before {
          content: '';
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
          animation: shimmer 3s infinite;
        }

        @keyframes shimmer {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .chat-header-content {
          position: relative;
          z-index: 2;
        }

        .bot-avatar {
          width: 40px;
          height: 40px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 8px;
          border: 2px solid rgba(255, 255, 255, 0.3);
        }

        .chat-title {
          font-size: 18px;
          font-weight: bold;
          margin: 0;
          color: white;
        }

        .chat-subtitle {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.8);
          margin: 0;
        }

        .close-btn {
          position: absolute;
          top: 15px;
          right: 15px;
          background: none;
          border: none;
          color: white;
          font-size: 18px;
          cursor: pointer;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
          z-index: 3;
        }

        .close-btn:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          background: #f8f9fa;
          position: relative;
        }

        .chat-messages::-webkit-scrollbar {
          width: 4px;
        }

        .chat-messages::-webkit-scrollbar-track {
          background: #f1f1f1;
        }

        .chat-messages::-webkit-scrollbar-thumb {
          background: #007bff;
          border-radius: 4px;
        }

        .message {
          margin-bottom: 15px;
          display: flex;
          align-items: flex-start;
          animation: fadeInUp 0.3s ease;
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .message.user {
          justify-content: flex-end;
        }

        .message-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          margin: 0 8px;
          flex-shrink: 0;
        }

        .message-avatar.bot {
          background: linear-gradient(135deg, #007bff, #0056b3);
          color: white;
        }

        .message-avatar.user {
          background: linear-gradient(135deg, #28a745, #20c997);
          color: white;
        }

        .message-content {
          max-width: 70%;
          padding: 12px 16px;
          border-radius: 18px;
          position: relative;
          word-wrap: break-word;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .message-content.bot {
          background: white;
          color: #333;
          border: 1px solid #e9ecef;
        }

        .message-content.user {
          background: linear-gradient(135deg, #007bff, #0056b3);
          color: white;
        }

        .message-time {
          font-size: 10px;
          margin-top: 4px;
          opacity: 0.7;
        }

        .typing-indicator {
          display: flex;
          align-items: center;
          padding: 12px 16px;
          background: white;
          border-radius: 18px;
          margin-left: 40px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
          border: 1px solid #e9ecef;
        }

        .typing-dots {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .typing-dot {
          width: 8px;
          height: 8px;
          background: #007bff;
          border-radius: 50%;
          animation: typing 1.4s infinite;
        }

        .typing-dot:nth-child(2) {
          animation-delay: 0.2s;
        }

        .typing-dot:nth-child(3) {
          animation-delay: 0.4s;
        }

        @keyframes typing {
          0%, 60%, 100% {
            transform: translateY(0);
          }
          30% {
            transform: translateY(-10px);
          }
        }

        .quick-questions {
          padding: 15px 20px;
          background: white;
          border-top: 1px solid #e9ecef;
        }

        .quick-questions h6 {
          font-size: 12px;
          color: #6c757d;
          margin-bottom: 10px;
          font-weight: 600;
        }

        .quick-question-btn {
          display: block;
          width: 100%;
          text-align: left;
          background: #f8f9fa;
          border: 1px solid #e9ecef;
          border-radius: 8px;
          padding: 8px 12px;
          margin-bottom: 6px;
          font-size: 12px;
          color: #495057;
          cursor: pointer;
          transition: all 0.2s;
        }

        .quick-question-btn:hover {
          background: #007bff;
          color: white;
          border-color: #007bff;
          transform: translateX(2px);
        }

        .chat-input {
          padding: 20px;
          background: white;
          border-top: 1px solid #e9ecef;
          border-radius: 0 0 15px 15px;
        }

        .input-group {
          display: flex;
          gap: 10px;
          align-items: flex-end;
        }

        .message-input {
          flex: 1;
          border: 2px solid #e9ecef;
          border-radius: 20px;
          padding: 12px 16px;
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s;
          resize: none;
          min-height: 44px;
          max-height: 100px;
        }

        .message-input:focus {
          border-color: #007bff;
          box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
        }

        .send-btn {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: linear-gradient(135deg, #007bff, #0056b3);
          border: none;
          color: white;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
          box-shadow: 0 2px 8px rgba(0, 123, 255, 0.3);
        }

        .send-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 123, 255, 0.4);
        }

        .send-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .online-indicator {
          position: absolute;
          top: 15px;
          left: 70px;
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.9);
        }

        .status-dot {
          width: 8px;
          height: 8px;
          background: #28a745;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0% {
            box-shadow: 0 0 0 0 rgba(40, 167, 69, 0.7);
          }
          70% {
            box-shadow: 0 0 0 10px rgba(40, 167, 69, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(40, 167, 69, 0);
          }
        }

        /* Responsive */
        @media (max-width: 480px) {
          .chat-window {
            width: calc(100vw - 20px);
            right: 10px;
            bottom: 80px;
            height: 70vh;
          }
          
          .chatbot-container {
            right: 10px;
            bottom: 10px;
          }
        }
      `}</style>

      <div className="chatbot-container">
        {/* Botón para abrir/cerrar chat */}
        <button
          className="chat-toggle-btn"
          onClick={() => setIsOpen(!isOpen)}
          style={{ display: isOpen ? 'none' : 'flex' }}
          title="Abrir chat de ayuda"
        >
          <FontAwesomeIcon icon={faComments} />
        </button>

        {/* Ventana del chat */}
        <div className={`chat-window ${isOpen ? 'open' : 'closed'}`}>
          {/* Header */}
          <div className="chat-header">
            <button
              className="close-btn"
              onClick={() => setIsOpen(false)}
              title="Cerrar chat"
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            
            <div className="online-indicator">
              <div className="status-dot"></div>
              <span>En línea</span>
            </div>
            
            <div className="chat-header-content">
              <div className="bot-avatar">
                <FontAwesomeIcon icon={faRobot} size="lg" />
              </div>
              <h5 className="chat-title">HotelBot</h5>
              <p className="chat-subtitle">Asistente Virtual del Hotel</p>
            </div>
          </div>

          {/* Mensajes */}
          <div className="chat-messages">
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.sender}`}>
                {message.sender === 'bot' && (
                  <div className="message-avatar bot">
                    <FontAwesomeIcon icon={faRobot} />
                  </div>
                )}
                
                <div className={`message-content ${message.sender}`}>
                  <div className="message-text">
                    {message.text}
                  </div>
                  <div className="message-time">
                    {formatTime(message.timestamp)}
                  </div>
                </div>
                
                {message.sender === 'user' && (
                  <div className="message-avatar user">
                    <FontAwesomeIcon icon={faUser} />
                  </div>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="message bot">
                <div className="message-avatar bot">
                  <FontAwesomeIcon icon={faRobot} />
                </div>
                <div className="typing-indicator">
                  <div className="typing-dots">
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                  </div>
                  <span style={{ marginLeft: '8px', fontSize: '12px', color: '#6c757d' }}>
                    Escribiendo...
                  </span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Preguntas rápidas */}
          {messages.length === 1 && !isLoading && (
            <div className="quick-questions">
              <h6>💡 Preguntas frecuentes:</h6>
              {quickQuestions.slice(0, 3).map((question, index) => (
                <button
                  key={index}
                  className="quick-question-btn"
                  onClick={() => handleQuickQuestion(question)}
                >
                  {question}
                </button>
              ))}
            </div>
          )}

          {/* Input para escribir mensajes */}
          <div className="chat-input">
            <div className="input-group">
              <textarea
                ref={inputRef}
                className="message-input"
                rows="1"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Escribe tu mensaje aquí..."
                disabled={isLoading}
              />
              <button
                className="send-btn"
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || isLoading}
                title="Enviar mensaje"
              >
                {isLoading ? (
                  <FontAwesomeIcon icon={faSpinner} spin />
                ) : (
                  <FontAwesomeIcon icon={faPaperPlane} />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ChatBot;
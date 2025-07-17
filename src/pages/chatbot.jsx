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
import styles from '@/styles/Chatbot.module.css';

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

  // Función para formatear el texto del bot de manera estructurada
  const formatBotMessage = (text) => {
    const lines = text.split('\n');
    const formattedContent = [];
    let currentList = [];
    let currentParagraph = '';
    let listType = null; // 'bullet' o 'number'

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      
      // Verificar si es un elemento de lista con guiones
      if (trimmedLine.match(/^[-•]\s/)) {
        // Si había un párrafo previo, agregarlo
        if (currentParagraph.trim()) {
          formattedContent.push(
            <p key={`p-${index}`} className={styles.messageP}>
              {currentParagraph.trim()}
            </p>
          );
          currentParagraph = '';
        }
        
        // Agregar al listado actual
        currentList.push(trimmedLine.replace(/^[-•]\s/, ''));
        listType = 'bullet';
      }
      // Verificar si es un elemento de lista numerada
      else if (trimmedLine.match(/^\d+\.\s/)) {
        if (currentParagraph.trim()) {
          formattedContent.push(
            <p key={`p-${index}`} className={styles.messageP}>
              {currentParagraph.trim()}
            </p>
          );
          currentParagraph = '';
        }
        
        currentList.push(trimmedLine.replace(/^\d+\.\s/, ''));
        listType = 'number';
      }
      // Línea vacía - puede terminar una lista o separar párrafos
      else if (trimmedLine === '') {
        if (currentList.length > 0) {
          // Cerrar lista actual
          formattedContent.push(
            <ul key={`list-${index}`} className={listType === 'bullet' ? styles.bulletList : styles.numberList}>
              {currentList.map((item, itemIndex) => (
                <li key={itemIndex} className={styles.listItem}>
                  {item}
                </li>
              ))}
            </ul>
          );
          currentList = [];
          listType = null;
        } else if (currentParagraph.trim()) {
          formattedContent.push(
            <p key={`p-${index}`} className={styles.messageP}>
              {currentParagraph.trim()}
            </p>
          );
          currentParagraph = '';
        }
      }
      // Línea normal de texto
      else {
        // Si hay una lista pendiente, cerrarla primero
        if (currentList.length > 0) {
          formattedContent.push(
            <ul key={`list-${index}`} className={listType === 'bullet' ? styles.bulletList : styles.numberList}>
              {currentList.map((item, itemIndex) => (
                <li key={itemIndex} className={styles.listItem}>
                  {item}
                </li>
              ))}
            </ul>
          );
          currentList = [];
          listType = null;
        }
        
        // Agregar al párrafo actual
        currentParagraph += (currentParagraph ? ' ' : '') + trimmedLine;
      }
    });

    // Cerrar elementos pendientes
    if (currentList.length > 0) {
      formattedContent.push(
        <ul key="final-list" className={listType === 'bullet' ? styles.bulletList : styles.numberList}>
          {currentList.map((item, itemIndex) => (
            <li key={itemIndex} className={styles.listItem}>
              {item}
            </li>
          ))}
        </ul>
      );
    }
    
    if (currentParagraph.trim()) {
      formattedContent.push(
        <p key="final-p" className={styles.messageP}>
          {currentParagraph.trim()}
        </p>
      );
    }

    return formattedContent.length > 0 ? formattedContent : [<p key="single" className={styles.messageP}>{text}</p>];
  };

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
    <div className={styles.chatbotContainer}>
      {/* Botón para abrir/cerrar chat */}
      <button
        className={styles.chatToggleBtn}
        onClick={() => setIsOpen(!isOpen)}
        style={{ display: isOpen ? 'none' : 'flex' }}
        title="Abrir chat de ayuda"
      >
        <FontAwesomeIcon icon={faComments} />
      </button>

      {/* Ventana del chat */}
      <div className={`${styles.chatWindow} ${isOpen ? styles.open : styles.closed}`}>
        {/* Header */}
        <div className={styles.chatHeader}>
          <button
            className={styles.closeBtn}
            onClick={() => setIsOpen(false)}
            title="Cerrar chat"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          
          <div className={styles.onlineIndicator}>
            <div className={styles.statusDot}></div>
            <span>En línea</span>
          </div>
          
          <div className={styles.chatHeaderContent}>
            <div className={styles.botAvatar}>
              <FontAwesomeIcon icon={faRobot} size="lg" />
            </div>
            <h5 className={styles.chatTitle}>HotelBot</h5>
            <p className={styles.chatSubtitle}>Asistente Virtual del Hotel</p>
          </div>
        </div>

        {/* Mensajes */}
        <div className={styles.chatMessages}>
          {messages.map((message) => (
            <div key={message.id} className={`${styles.message} ${message.sender === 'user' ? styles.user : ''}`}>
              {message.sender === 'bot' && (
                <div className={`${styles.messageAvatar} ${styles.bot}`}>
                  <FontAwesomeIcon icon={faRobot} />
                </div>
              )}
              
              <div className={`${styles.messageContent} ${styles[message.sender]}`}>
                <div className={styles.messageText}>
                  {message.sender === 'bot' ? 
                    formatBotMessage(message.text) : 
                    message.text
                  }
                </div>
                <div className={styles.messageTime}>
                  {formatTime(message.timestamp)}
                </div>
              </div>
              
              {message.sender === 'user' && (
                <div className={`${styles.messageAvatar} ${styles.user}`}>
                  <FontAwesomeIcon icon={faUser} />
                </div>
              )}
            </div>
          ))}
          
          {isLoading && (
            <div className={`${styles.message} ${styles.bot}`}>
              <div className={`${styles.messageAvatar} ${styles.bot}`}>
                <FontAwesomeIcon icon={faRobot} />
              </div>
              <div className={styles.typingIndicator}>
                <div className={styles.typingDots}>
                  <div className={styles.typingDot}></div>
                  <div className={styles.typingDot}></div>
                  <div className={styles.typingDot}></div>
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
          <div className={styles.quickQuestions}>
            <h6>💡 Preguntas frecuentes:</h6>
            {quickQuestions.slice(0, 3).map((question, index) => (
              <button
                key={index}
                className={styles.quickQuestionBtn}
                onClick={() => handleQuickQuestion(question)}
              >
                {question}
              </button>
            ))}
          </div>
        )}

        {/* Input para escribir mensajes */}
        <div className={styles.chatInput}>
          <div className={styles.inputGroup}>
            <textarea
              ref={inputRef}
              className={styles.messageInput}
              rows="1"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Escribe tu mensaje aquí..."
              disabled={isLoading}
            />
            <button
              className={styles.sendBtn}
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
  );
};

export default ChatBot;
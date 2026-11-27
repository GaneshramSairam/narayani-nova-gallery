import React from 'react';
import logo from '../assets/Narayani Nila updated complete logo.png';

const PaymentSuccess = ({ onClose, order }) => {
  return (
    <div className="success-container">
      <div className="success-icon">
        <img src={logo} alt="Narayani Nila Gallery" className="success-logo" />
      </div>

      <h2>{order?.status === 'Quote Pending' ? 'Courier Quote Requested!' : 'Order Received!'}</h2>

      <div className="message-box">
        <p className="main-msg">
          Thank you for shopping at Narayani Nila Gallery.
        </p>
        <p className="sub-msg">
          {order?.status === 'Quote Pending'
            ? 'Your order draft has been saved. Our team will confirm the actual courier charge for your destination before requesting payment.'
            : 'Your order has been received. Our team will verify your payment shortly. Once verified, we will contact you with confirmation.'}
        </p>
      </div>

      <div className="order-info">
        <p>Order ID: <strong>{order?.id}</strong></p>
        {order?.subtotal !== undefined && (
          <p>Items Subtotal: <strong>₹{Number(order.subtotal).toFixed(2)}</strong></p>
        )}
        <p>
          Delivery Charges:{' '}
          <strong>
            {order?.deliveryCharge === null || order?.status === 'Quote Pending'
              ? 'Courier charge pending confirmation'
              : (Number(order?.deliveryCharge) === 0 ? 'FREE' : `₹${Number(order?.deliveryCharge || 0).toFixed(2)}`)}
          </strong>
        </p>
        <p>
          {order?.status === 'Quote Pending' ? 'Merchandise Total (Pending Quote):' : 'Total:'}{' '}
          <strong>₹{Number(order?.total || 0).toFixed(2)}</strong>
        </p>
      </div>

      <button className="close-btn" onClick={onClose}>
        Continue Shopping
      </button>

      <style>{`
        .success-container {
          padding: 2rem;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          animation: fadeIn 0.5s ease;
        }

        .success-icon {
          margin-bottom: 1.5rem;
          animation: scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .success-logo {
          width: 120px;
          height: auto;
          filter: drop-shadow(0 0 15px rgba(212, 175, 55, 0.4));
        }

        h2 {
          color: var(--color-primary-glow);
          margin-bottom: 1.5rem;
          font-size: 2rem;
        }

        .message-box {
          background: rgba(212, 175, 55, 0.1);
          border: 1px solid var(--color-gold-mid);
          padding: 1.5rem;
          border-radius: var(--radius-md);
          margin-bottom: 2rem;
          max-width: 400px;
        }

        .main-msg {
          font-size: 1.1rem;
          color: var(--color-text);
          margin-bottom: 1rem;
          font-weight: 600;
        }

        .sub-msg {
          color: var(--color-text-muted);
          font-size: 0.95rem;
          line-height: 1.6;
        }

        .order-info {
          margin-bottom: 2rem;
          color: var(--color-text-muted);
        }

        .order-info p {
          margin: 0.5rem 0;
        }

        .close-btn {
          background: transparent;
          color: var(--color-gold-highlight);
          border: 1px solid var(--color-gold-highlight);
          padding: 0.75rem 2rem;
          border-radius: 30px;
          font-size: 1rem;
          cursor: pointer;
          transition: all 0.3s ease;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .close-btn:hover {
          background: var(--color-gold-highlight);
          color: var(--color-bg);
          box-shadow: 0 0 15px rgba(212, 175, 55, 0.4);
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes scaleIn {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default PaymentSuccess;

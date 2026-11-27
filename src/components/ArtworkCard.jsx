import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { formatDiscountDisplay } from '../utils/pricingUtils';

const ArtworkCard = ({ artwork, onClick }) => {
  const { addToCart } = useCart();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Derive images list, consistent with ImageModal logic
  const images = artwork.images && artwork.images.length > 0
    ? artwork.images
    : (artwork.imageUrl ? [artwork.imageUrl] : []);

  const currentImage = images[currentIndex] || artwork.imageUrl;

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    addToCart(artwork);
  };

  return (
    <div
      className="artwork-card"
      onClick={() => onClick(artwork)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="image-container">
        <img src={currentImage} alt={artwork.title} loading="lazy" />

        {/* Carousel Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button
              className={`carousel-nav prev ${isHovered ? 'visible' : ''}`}
              onClick={handlePrev}
            >
              &#10094;
            </button>
            <button
              className={`carousel-nav next ${isHovered ? 'visible' : ''}`}
              onClick={handleNext}
            >
              &#10095;
            </button>

            {/* Dots Indicator */}
            <div className={`carousel-dots ${isHovered ? 'visible' : ''}`}>
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`dot ${idx === currentIndex ? 'active' : ''}`}
                />
              ))}
            </div>
          </>
        )}

        <div className="overlay">
          <h3 className="artwork-title">{artwork.title}</h3>
          <p className="artwork-artist">{artwork.artist}</p>
        </div>
      </div>
      <div className="card-info">
        <div className="info-header">
          <p className="artwork-description">{artwork.description}</p>
          <div className="price-container">
            {artwork.discountPercent > 0 ? (
              <>
                <span className="original-price">₹{artwork.basePrice}</span>
                <span className="price">₹{artwork.price}</span>
                <span className="discount-badge">{formatDiscountDisplay(artwork.discountPercent)}% OFF</span>
              </>
            ) : (
              <span className="price">₹{artwork.price}</span>
            )}
          </div>
        </div>
        <button className="add-btn" onClick={handleAddToCart}>
          Add to Cart
        </button>
      </div>

      <style>{`
        .artwork-card {
          background: var(--color-surface);
          border-radius: 16px;
          overflow: hidden;
          transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.4s ease;
          border: 1px solid rgba(197, 160, 40, 0.3);
          height: 100%;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          position: relative;
        }

        .artwork-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          border-radius: 16px;
          box-shadow: inset 0 0 0 1px rgba(212, 175, 55, 0.1);
          pointer-events: none;
          z-index: 2;
        }

        .artwork-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 15px 35px -5px rgba(0, 0, 0, 0.35), 0 0 15px rgba(212, 175, 55, 0.15);
          border-color: var(--color-gold-mid);
        }

        .image-container {
          position: relative;
          width: 100%;
          padding-top: 75%;
          overflow: hidden;
        }

        .image-container img {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: opacity 0.3s ease; /* changed from transform to opacity for smoother switch, transform conflicts with hover zoom if not careful */
        }
        
        /* Retain zoom on hover for the image itself */
        .artwork-card:hover .image-container img {
           transform: scale(1.05); /* Restore zoom */
           transition: transform 0.5s ease;
        }

        /* Carousel Navigation */
        .carousel-nav {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          background: rgba(0, 0, 0, 0.6);
          color: var(--color-gold-highlight);
          border: none;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 10;
          opacity: 0;
          transition: opacity 0.3s, background 0.3s;
          font-size: 1rem;
        }

        .carousel-nav.visible {
          opacity: 1;
        }

        .carousel-nav:hover {
          background: var(--color-gold-mid);
          color: #000;
        }

        .carousel-nav.prev {
          left: 10px;
        }

        .carousel-nav.next {
          right: 10px;
        }
        
        .carousel-dots {
            position: absolute;
            bottom: 40px; /* Above overlay */
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            gap: 5px;
            z-index: 10;
            opacity: 0;
            transition: opacity 0.3s;
        }
        
        .carousel-dots.visible {
            opacity: 1;
        }
        
        .dot {
            width: 6px;
            height: 6px;
            background: rgba(255,255,255,0.5);
            border-radius: 50%;
            box-shadow: 0 1px 2px rgba(0,0,0,0.5);
        }
        
        .dot.active {
            background: var(--color-gold-highlight);
            transform: scale(1.2);
        }

        .overlay {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          background: linear-gradient(to top, rgba(0,0,0,0.9), transparent);
          padding: 1.5rem;
          transform: translateY(100%);
          transition: transform var(--transition-normal);
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          z-index: 5; /* Ensure under nav buttons */
        }

        .artwork-card:hover .overlay {
          transform: translateY(0);
        }

        .artwork-title {
          color: var(--color-text-title);
          font-family: var(--font-heading);
          font-size: 1.35rem;
          font-weight: 600;
          margin-bottom: 0.25rem;
          letter-spacing: 0.02em;
        }

        .artwork-artist {
          color: var(--color-text-subtitle);
          font-size: 0.9rem;
          font-weight: 400;
          font-style: italic;
        }

        .card-info {
          padding: 1.25rem;
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .info-header {
          flex-grow: 1;
        }

        .artwork-description {
          color: var(--color-text-muted);
          font-size: 0.95rem;
          line-height: 1.6;
          margin-bottom: 0.75rem;
          font-weight: 300;
        }

        .price-container {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            flex-wrap: wrap;
        }

        .original-price {
            text-decoration: line-through;
            color: var(--color-text-muted);
            font-size: 0.9rem;
        }

        .price {
          color: var(--color-gold-sharp);
          font-weight: 700;
          font-size: 1.25rem;
          letter-spacing: 0.05em;
        }

        .discount-badge {
            background: #d32f2f;
            color: white;
            font-size: 0.75rem;
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: bold;
        }

        .add-btn {
          width: 100%;
          padding: 0.85rem;
          background: linear-gradient(to bottom, #4C0B0D, #3A080A);
          border: 1px solid var(--color-gold-mid);
          color: var(--color-gold-highlight);
          border-radius: 8px;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          font-size: 0.9rem;
          transition: all 0.2s ease;
          box-shadow: 0 4px 6px rgba(0,0,0,0.2);
        }

        .add-btn:hover {
          background: linear-gradient(to bottom, #5E1A1F, #4C0B0D);
          color: #fff;
          border-color: var(--color-gold-highlight);
          box-shadow: 0 0 15px rgba(212, 175, 55, 0.4);
        }

        .add-btn:active {
          transform: scale(0.97);
        }
      `}</style>
    </div>
  );
};

export default ArtworkCard;

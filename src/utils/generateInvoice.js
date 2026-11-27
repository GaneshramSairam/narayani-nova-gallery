import jsPDF from 'jspdf';
import logo from '../assets/Narayani Nila updated complete logo.png';

export const generateInvoice = async (order, invoiceSettings = {}) => {
    const { items: cartItems = [], total: totalAmount } = order;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Helper to load image
    const loadImage = (src) => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    };

    // --- Premium Luxury Invoice Design ---

    // 1. Background & Header
    // Full page background (Very light cream for luxury feel)
    doc.setFillColor(253, 251, 247); // #fdfbf7
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    // Top Header Bar (Deep Wine)
    doc.setFillColor(76, 11, 13); // #4C0B0D
    doc.rect(0, 0, pageWidth, 65, 'F');

    // Gold Accent Line under header
    doc.setDrawColor(212, 175, 55); // #D4AF37
    doc.setLineWidth(1.5);
    doc.line(0, 65, pageWidth, 65);

    // 2. Branding (Header)
    try {
        const logoImg = await loadImage(logo);
        const logoWidth = 25;
        const logoHeight = 25;
        const logoX = (pageWidth - logoWidth) / 2;
        doc.addImage(logoImg, 'PNG', logoX, 5, logoWidth, logoHeight);
    } catch (e) {
        console.warn("Could not load logo for invoice", e);
    }

    // Brand Name
    doc.setTextColor(212, 175, 55); // Gold
    doc.setFontSize(24);
    doc.setFont('times', 'bold');
    doc.text("Narayani Nila Gallery", pageWidth / 2, 40, { align: 'center' });

    // Tagline
    doc.setTextColor(229, 201, 120); // Soft Gold
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text("CURATED JEWELS & SAREES - STYLED FOR YOU", pageWidth / 2, 50, { align: 'center' });

    // 3. Invoice Details Section
    doc.setTextColor(76, 11, 13); // Deep Wine
    doc.setFontSize(18);
    doc.setFont('times', 'bold');
    doc.text("INVOICE", 20, 80);

    // Date & ID
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100); // Grey
    const orderDate = order.date ? new Date(order.date).toLocaleDateString() : new Date().toLocaleDateString();
    doc.text(`Date: ${orderDate}`, 20, 88);
    const invoiceId = order.id ? `#${order.id}` : `#NIL-${Date.now().toString().slice(-6)}`;
    doc.text(`Invoice ID: ${invoiceId}`, 20, 94);

    // Bill To Section
    const customer = order.customer || {};
    doc.setFontSize(12);
    doc.setTextColor(76, 11, 13);
    doc.setFont('times', 'bold');
    doc.text("BILL TO", 130, 80);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);

    let billToY = 88;
    doc.text(customer.name || 'Valued Customer', 130, billToY);
    billToY += 5;

    if (customer.email) {
        doc.text(customer.email, 130, billToY);
        billToY += 5;
    }

    if (customer.phone) {
        doc.text(customer.phone, 130, billToY);
        billToY += 5;
    }

    if (customer.address) {
        const addressLines = doc.splitTextToSize(customer.address, 65);
        doc.text(addressLines, 130, billToY);
    }

    // 4. Table Design
    let yPos = 130;

    // Table Header Background
    doc.setFillColor(76, 11, 13); // Deep Wine
    doc.rect(20, yPos - 8, pageWidth - 40, 12, 'F');

    // Table Header Text
    doc.setTextColor(255, 255, 255); // White
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text("ITEM DESCRIPTION", 25, yPos);
    doc.text("QTY", 95, yPos, { align: 'center' });
    doc.text("MRP", 117.5, yPos, { align: 'right' });
    doc.text("DISC", 136, yPos, { align: 'right' });
    doc.text("PRICE", 157.3, yPos, { align: 'right' });
    doc.text("TOTAL", 183, yPos, { align: 'right' });

    yPos += 15;

    // Table Content
    doc.setTextColor(60, 60, 60); // Dark Grey
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    cartItems.forEach((item, index) => {
        // Alternating row background
        if (index % 2 === 0) {
            doc.setFillColor(248, 245, 240);
            doc.rect(20, yPos - 6, pageWidth - 40, 10, 'F');
        }

        const basePrice = item.basePrice || item.price;
        const discount = item.discountPercent || 0;

        const productCode = item.artist ? ` [${item.artist}]` : '';
        const titleWithCode = item.title + productCode;

        const splitTitle = doc.splitTextToSize(titleWithCode, 70);
        doc.text(splitTitle, 25, yPos);

        doc.text(String(item.quantity), 95, yPos, { align: 'center' });
        doc.text(`Rs. ${basePrice}`, 119.3, yPos, { align: 'right' });
        doc.text(`${discount}%`, 135, yPos, { align: 'right' });
        doc.text(`Rs. ${item.price.toFixed(2)}`, 160, yPos, { align: 'right' });
        doc.text(`Rs. ${(item.price * item.quantity).toFixed(2)}`, 185, yPos, { align: 'right' });

        yPos += (splitTitle.length * 5) + 5;
    });

    // 5. Totals Section
    yPos += 8;
    // Decorative Line
    doc.setDrawColor(212, 175, 55); // Gold
    doc.setLineWidth(0.5);
    doc.line(20, yPos, pageWidth - 20, yPos);

    yPos += 10;

    const itemsSubtotal = order.subtotal !== undefined ? Number(order.subtotal) : cartItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
    const totalMRP = cartItems.reduce((acc, item) => acc + (item.basePrice || item.price) * item.quantity, 0);
    const totalSavings = totalMRP - itemsSubtotal;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    if (totalSavings > 0) {
        doc.setTextColor(100, 100, 100);
        doc.text(`Total MRP: Rs. ${totalMRP.toFixed(2)}`, 185, yPos, { align: 'right' });
        yPos += 6;
        doc.setTextColor(40, 140, 40);
        doc.text(`Total Savings: -Rs. ${totalSavings.toFixed(2)}`, 185, yPos, { align: 'right' });
        yPos += 6;
    }

    // Subtotal line
    doc.setTextColor(80, 80, 80);
    doc.text(`Items Subtotal: Rs. ${itemsSubtotal.toFixed(2)}`, 185, yPos, { align: 'right' });
    yPos += 6;

    // Delivery Charge line (if recorded or present)
    if (order.deliveryCharge === null || order.status === 'Quote Pending') {
        doc.text('Delivery Charges: Courier charge pending confirmation', 185, yPos, { align: 'right' });
        yPos += 6;
    } else if (order.deliveryCharge !== undefined) {
        const delCharge = Number(order.deliveryCharge) || 0;
        const delText = delCharge === 0 ? 'FREE' : `Rs. ${delCharge.toFixed(2)}`;
        doc.text(`Delivery Charges: ${delText}`, 185, yPos, { align: 'right' });
        yPos += 6;
    }

    if (order.deliveryBreakdown?.reason) {
        doc.setFontSize(8);
        doc.setTextColor(110, 110, 110);
        doc.text(`Shipping Rule: ${order.deliveryBreakdown.reason}`, 185, yPos, { align: 'right' });
        yPos += 6;
        doc.setFontSize(10);
    }

    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(76, 11, 13); // Deep Wine
    doc.text(order.status === 'Quote Pending' ? "SUBTOTAL (PENDING QUOTE)" : "TOTAL PAID", 135, yPos, { align: 'right' });

    doc.setFontSize(16);
    doc.setTextColor(212, 175, 55); // Gold
    doc.text(`Rs. ${Number(totalAmount).toFixed(2)}`, 185, yPos, { align: 'right' });

    // 6. Footer (Luxury Band)
    const footerHeight = 30;
    const footerY = pageHeight - footerHeight;

    doc.setFillColor(58, 9, 10); // Secondary Wine #3A090A
    doc.rect(0, footerY, pageWidth, footerHeight, 'F');

    // Footer Text
    doc.setTextColor(229, 201, 120); // Soft Gold
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    const centerX = pageWidth / 2;
    const address = invoiceSettings.address || "Parsn Karthik Apts, Vadapalani, Chennai - 600026";
    const email = invoiceSettings.email || "support@nilagallery.com";
    const website = invoiceSettings.website || "www.nilagallery.com";

    doc.text(`${address}  |  ${email}  |  ${website}`, centerX, footerY + 12, { align: 'center' });
    doc.text("Thank you for being part of the Narayani Nila Family", centerX, footerY + 22, { align: 'center' });

    // Save PDF
    try {
        const timestamp = Date.now();
        const safeId = (order.id || `NIL-${timestamp}`).replace(/[^a-zA-Z0-9-_]/g, '');
        doc.save(`Nila_Gallery_${safeId}.pdf`);
    } catch (error) {
        console.error("Error generating invoice:", error);
        alert("There was an error generating your invoice. Please try again.");
    }
};

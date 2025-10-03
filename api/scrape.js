const axios = require('axios');
const cheerio = require('cheerio');

// This is a Vercel Serverless Function
export default async function handler(request, response) {
    const { q } = request.query;

    if (!q) {
        return response.status(400).json({ error: 'Search query "q" is required.' });
    }

    const searchUrl = `https://medex.com.bd/search?q=${encodeURIComponent(q)}`;

    try {
        const { data: html } = await axios.get(searchUrl, {
            headers: {
                // Use a more modern and common user-agent to better mimic a real browser
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Connection': 'keep-alive',
            }
        });

        const $ = cheerio.load(html);
        const medicines = [];
        let idCounter = 1;

        $('.product-item-container').each((_, el) => {
            const container = $(el);
            const name = container.find('h3.product-title a').text().trim();
            const ingredient = container.find('div.product-sub-title').text().trim();
            const priceText = container.find('.product-price').first().text().trim();
            const unitPriceMatch = priceText.match(/৳\s*([\d.]+)/);
            const unitPrice = unitPriceMatch ? parseFloat(unitPriceMatch[1]) : 0;
            const unitsPerStrip = 10;
            const stripPrice = unitPrice * unitsPerStrip;

            if (name && unitPrice > 0) {
                 medicines.push({
                    id: idCounter++,
                    name,
                    ingredient,
                    unitPrice,
                    stripPrice,
                    unitsPerStrip,
                });
            }
        });
        
        return response.status(200).json(medicines);

    } catch (error) {
        console.error('Scraping failed:', error.message);
        // Send a more specific error back to the frontend
        return response.status(500).json({ error: 'Failed to fetch data from the external site. It may be temporarily down or blocking requests.' });
    }
}


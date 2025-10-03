const axios = require('axios');
const cheerio = require('cheerio');

// This is a Vercel Serverless Function
export default async function handler(request, response) {
    // Get the search query from the URL (e.g., /api/scrape?q=napa)
    const { q } = request.query;

    if (!q) {
        return response.status(400).json({ error: 'Search query "q" is required.' });
    }

    const searchUrl = `https://medex.com.bd/search?q=${encodeURIComponent(q)}`;

    try {
        // Fetch the HTML from the Medex search results page
        const { data: html } = await axios.get(searchUrl, {
            headers: {
                // Use a common user-agent to mimic a real browser
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        // Load the HTML into Cheerio for parsing
        const $ = cheerio.load(html);

        const medicines = [];
        let idCounter = 1;

        // Find each medicine container and extract data
        // This selector targets the main container for each drug in the search results
        $('.product-item-container').each((_, el) => {
            const container = $(el);
            const name = container.find('h3.product-title a').text().trim();
            const ingredient = container.find('div.product-sub-title').text().trim();
            
            // Medex price format can be complex. We'll find the first price available.
            const priceText = container.find('.product-price').first().text().trim();
            // Example priceText: "৳ 2.50 / Piece"
            const unitPriceMatch = priceText.match(/৳\s*([\d.]+)/);
            const unitPrice = unitPriceMatch ? parseFloat(unitPriceMatch[1]) : 0;
            
            // We can't easily get strip price from the search page, so we'll estimate or omit it
            // For this demo, we'll just set some defaults.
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
        
        // Return the found medicines as a JSON array
        return response.status(200).json(medicines);

    } catch (error) {
        console.error('Scraping failed:', error);
        return response.status(500).json({ error: 'Failed to scrape data.' });
    }
}

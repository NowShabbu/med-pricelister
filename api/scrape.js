const axios = require('axios');
const cheerio = require('cheerio');
const { URLSearchParams } = require('url');

// This Vercel Serverless Function scrapes the DGDA website
export default async function handler(request, response) {
    const { q } = request.query;

    if (!q) {
        return response.status(400).json({ error: 'Search query "q" is required.' });
    }

    const searchUrl = 'https://dgdagov.info/index.php/search-price';

    try {
        // The DGDA website uses a POST request to submit the search form.
        // We need to simulate this by sending form data.
        const params = new URLSearchParams();
        params.append('name', q);

        const { data: html } = await axios.post(searchUrl, params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
            }
        });

        const $ = cheerio.load(html);
        const medicines = [];
        let idCounter = 1;

        // The results are in a table with the class 'table-striped'
        $('.table-striped tbody tr').each((_, el) => {
            const columns = $(el).find('td');
            if (columns.length >= 5) {
                const genericName = $(columns[0]).text().trim();
                const brandName = $(columns[1]).text().trim();
                const strength = $(columns[3]).text().trim();
                const priceText = $(columns[4]).text().trim();

                // Clean the price text to get only the number
                const unitPrice = parseFloat(priceText.replace(/[^0-9.]/g, ''));

                if (brandName && !isNaN(unitPrice) && unitPrice > 0) {
                    medicines.push({
                        id: idCounter++,
                        name: brandName,
                        ingredient: `${genericName} (${strength})`,
                        unitPrice: unitPrice,
                        // Assume 10 units per strip as this data is not on the site
                        unitsPerStrip: 10, 
                        stripPrice: unitPrice * 10 
                    });
                }
            }
        });
        
        return response.status(200).json(medicines);

    } catch (error) {
        console.error('Scraping failed:', error.message);
        return response.status(500).json({ error: 'Failed to fetch data from the DGDA website.' });
    }
}


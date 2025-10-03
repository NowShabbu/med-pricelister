import os
import pandas as pd
import json
import re

def extract_unit_price(package_container):
    """
    Extracts the unit price from the package container string.
    """
    try:
        # Use regex to find the first occurrence of 'Unit Price: ৳ XX.XX'
        match = re.search(r'unit price:\s*৳\s*([\d,]+\.\d{2})', str(package_container).lower())
        if match:
            # Remove commas for proper float conversion
            price_str = match.group(1).replace(',', '')
            return float(price_str)
    except (ValueError, TypeError):
        return 0.00
    return 0.00

def process_medicine_data():
    """
    Reads medicine.csv, processes it, and saves it into chunked JSON files
    based on the first letter of the brand name.
    """
    input_csv_path = 'medicine.csv'
    output_dir = 'data/processed'

    if not os.path.exists(output_dir):
        os.makedirs(output_dir)

    try:
        df = pd.read_csv(input_csv_path, on_bad_lines='skip')
        print(f"Successfully read {len(df)} rows from {input_csv_path}")
    except FileNotFoundError:
        print(f"Error: {input_csv_path} not found.")
        return

    # Create a dictionary to hold data for each letter
    medicines_by_letter = {chr(i): [] for i in range(ord('a'), ord('z') + 1)}

    for index, row in df.iterrows():
        brand_name = row.get('brand name')
        if pd.notna(brand_name):
            first_letter = brand_name.strip().lower()[0]
            
            if 'a' <= first_letter <= 'z':
                unit_price = extract_unit_price(row.get('package container'))

                medicine_obj = {
                    'id': index, # Use dataframe index as a unique ID
                    'name': brand_name.strip(),
                    'ingredient': row.get('generic'),
                    'strength': row.get('strength'),
                    'manufacturer': row.get('manufacturer'),
                    'unitPrice': unit_price
                }
                medicines_by_letter[first_letter].append(medicine_obj)

    # Save each letter's data to a separate JSON file
    for letter, medicines in medicines_by_letter.items():
        if medicines: # Only create file if there is data
            file_path = os.path.join(output_dir, f'{letter}.json')
            with open(file_path, 'w') as f:
                json.dump(medicines, f, indent=2)
            print(f"Created {file_path} with {len(medicines)} entries.")

if __name__ == '__main__':
    process_medicine_data()


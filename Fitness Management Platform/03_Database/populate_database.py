import urllib.request
import re
import sys
import html
import openpyxl
import os

# Ensure console supports printing UTF-8 if output is redirected or printed
try:
    sys.stdout.reconfigure(encoding='utf-8')
except AttributeError:
    pass

alphabetical_links = {
  'Biceps': 'http://www.tuvayanon.net/V-6bb-01-01-03-Z-650716-1245.html',
  'Triceps': 'http://www.tuvayanon.net/V-6bb-01-01-04-B-650718-0015.html',
  'Forearms': 'http://www.tuvayanon.net/V-6bb-01-01-04-D-650718-0025.html',
  'Chest': 'http://www.tuvayanon.net/V-6bb-01-01-04-F-650718-0035.html',
  'Back': 'http://www.tuvayanon.net/V-6bb-01-01-04-H-650718-0046.html',
  'Lower-Back': 'http://www.tuvayanon.net/V-6bb-01-01-04-L-650718-0216.html',
  'Trapezius': 'http://www.tuvayanon.net/V-6bb-01-01-04-N-650718-0225.html',
  'Delts': 'http://www.tuvayanon.net/V-6bb-01-01-04-P-650718-0224.html',
  'Upper-Abdominal': 'http://www.tuvayanon.net/V-6bb-01-01-04-R-650718-0236.html',
  'Lower-Abdominal': 'http://www.tuvayanon.net/V-6bb-01-01-04-T-650718-0250.html',
  'Oblique': 'http://www.tuvayanon.net/V-6bb-01-01-04-V-650718-0408.html',
  'Quadriceps': 'http://www.tuvayanon.net/V-6bb-01-01-04-X-650718-0422.html',
  'Hamstrings': 'http://www.tuvayanon.net/V-6bb-01-01-04-Z-650718-0434.html',
  'Neck': 'http://www.tuvayanon.net/V-6bb-01-01-05-B-650718-0505.html',
  'Gluteus': 'http://www.tuvayanon.net/V-6bb-01-01-05-D-650718-0520.html',
  'Calves': 'http://www.tuvayanon.net/V-6bb-01-01-05-F-650718-0534.html',
}

excel_file = "Data Dictionary.xlsx"
headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

def scrape_exercises(name, url):
    print(f"Scraping {name} from {url}...")
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req) as resp:
            page_html = resp.read().decode('utf-8', errors='ignore')
        
        # Unescape HTML entities
        page_html = html.unescape(page_html)
        
        # Find all links
        raw_links = re.findall(r'<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)</a>', page_html)
        
        exercises = []
        for href, text in raw_links:
            # Strip tags and normalize spaces
            text_stripped = re.sub(r'<[^>]+>', '', text)
            text_clean = re.sub(r'\s+', ' ', text_stripped).strip()
            
            # Filtering rules:
            if not text_clean:
                continue
            # Skip if contains Thai characters
            if re.search(r'[\u0e00-\u0e7f]', text_clean):
                continue
            # Skip if pure number (pagination)
            if re.match(r'^\d+$', text_clean):
                continue
            # Skip if starts with url format
            if text_clean.startswith("http://") or text_clean.startswith("https://") or text_clean.startswith("www."):
                continue
            # Must end in .html (to be a valid exercise or article page link on this site)
            if not href.endswith(".html"):
                continue
            # Skip external links
            if "tuvayanon.net" not in href and href.startswith("http"):
                continue
                
            exercises.append(text_clean)
            
        print(f"  Successfully extracted {len(exercises)} exercises.")
        return exercises
    except Exception as e:
        print(f"  Error scraping {name}: {e}")
        return []

def main():
    if not os.path.exists(excel_file):
        print(f"Excel file '{excel_file}' not found!")
        sys.exit(1)
        
    print(f"Loading Excel workbook: {excel_file}")
    wb = openpyxl.load_workbook(excel_file)
    
    # Verify sheets
    for sheet_name in alphabetical_links.keys():
        if sheet_name not in wb.sheetnames:
            print(f"Error: Sheet '{sheet_name}' not found in workbook!")
            sys.exit(1)
            
    # Scraping and updating
    for sheet_name, url in alphabetical_links.items():
        exercises = scrape_exercises(sheet_name, url)
        
        if not exercises:
            print(f"Warning: No exercises retrieved for {sheet_name}. Sheet will not be modified.")
            continue
            
        ws = wb[sheet_name]
        
        # Clear existing rows (keep headers at row 1)
        max_row = ws.max_row
        if max_row > 1:
            # Clear row 2 onwards
            for row in range(2, max_row + 1):
                ws.cell(row=row, column=1).value = None
                ws.cell(row=row, column=2).value = None
                
        # Write new exercises
        for idx, ex_name in enumerate(exercises, 1):
            ws.cell(row=idx + 1, column=1).value = idx
            ws.cell(row=idx + 1, column=2).value = ex_name
            
        print(f"  Updated sheet '{sheet_name}' with {len(exercises)} rows.")
        
    # Save the workbook
    print("Saving workbook...")
    wb.save(excel_file)
    print("Excel file saved successfully!")

if __name__ == "__main__":
    main()

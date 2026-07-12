import os
import csv
import openpyxl

def main():
    db_dir = r"d:\Personal Document\MyCoach\Fitness Management Platform\03_Database"
    excel_path = os.path.join(db_dir, "Database.xlsx")
    
    if not os.path.exists(excel_path):
        print(f"Error: {excel_path} not found.")
        return
        
    print(f"Loading workbook from {excel_path}...")
    wb = openpyxl.load_workbook(excel_path, data_only=True)
    
    if "Exercise Master List" not in wb.sheetnames:
        print("Error: 'Exercise Master List' sheet not found in the workbook.")
        return
        
    sheet = wb["Exercise Master List"]
    rows = list(sheet.iter_rows(values_only=True))
    
    # Locate header row (index 2 contains 'Exercise ID')
    header_idx = None
    for idx, row in enumerate(rows):
        if row and row[0] == "Exercise ID":
            header_idx = idx
            break
            
    if header_idx is None:
        print("Error: Could not locate header row starting with 'Exercise ID'.")
        return
        
    headers = [cell for cell in rows[header_idx] if cell is not None]
    print(f"Found headers at row {header_idx + 1}: {headers}")
    
    exercise_data = []
    cardio_data = []
    
    for row in rows[header_idx + 1:]:
        if not row or not row[0]:
            continue
        # Check if first cell is a valid exercise ID (e.g. starting with EX-)
        ex_id = str(row[0]).strip()
        if not ex_id.startswith("EX-"):
            continue
            
        ex_name = str(row[1]).strip() if row[1] else ""
        movement_type = str(row[2]).strip() if row[2] else ""
        primary_target = str(row[3]).strip() if row[3] else ""
        secondary_target = str(row[4]).strip() if row[4] else ""
        equipment = str(row[5]).strip() if row[5] else ""
        mechanics = str(row[6]).strip() if row[6] else ""
        
        record = {
            "Exercise ID": ex_id,
            "Exercise Name": ex_name,
            "Movement Type": movement_type,
            "Primary Target": primary_target,
            "Secondary Target": secondary_target,
            "Equipment": equipment,
            "Mechanics": mechanics
        }
        
        # Sort into cardio vs weight training exercises
        if primary_target == "Cardiovascular System" or "Cardio" in movement_type:
            cardio_data.append(record)
        else:
            exercise_data.append(record)
            
    print(f"Extracted {len(exercise_data)} weight exercises and {len(cardio_data)} cardio exercises.")
    
    # Save exercises_master.csv
    exercises_csv = os.path.join(db_dir, "exercises_master.csv")
    with open(exercises_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=headers)
        writer.writeheader()
        writer.writerows(exercise_data)
    print(f"Saved {exercises_csv}")
    
    # Save cardio_master.csv
    cardio_csv = os.path.join(db_dir, "cardio_master.csv")
    with open(cardio_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=headers)
        writer.writeheader()
        writer.writerows(cardio_data)
    print(f"Saved {cardio_csv}")

if __name__ == "__main__":
    main()

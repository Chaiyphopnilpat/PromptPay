import { storage } from "./storage";
import type { InsertAITool } from "@shared/schema";
import * as fs from "fs";
import * as path from "path";

// Exchange rate USD to THB (you can update this or make it dynamic)
const USD_TO_THB_RATE = 35;

export async function importAIToolsFromExcel(): Promise<void> {
  try {
    // ใช้ Python script เพื่ออ่านไฟล์ Excel และแปลงเป็น JSON
    const { execSync } = require('child_process');
    
    console.log('Reading Excel file and converting to JSON...');
    const pythonScript = `
import pandas as pd
import json
import sys

try:
    # อ่านไฟล์ Excel
    df = pd.read_excel('ai_tools_5000_full.xlsx')
    
    # แปลงเป็น JSON
    tools_data = []
    for index, row in df.iterrows():
        tool = {
            'toolId': int(row['ID']),
            'toolName': str(row['Tool Name']),
            'category': str(row['Category']),
            'description': str(row['Description']),
            'url': str(row['URL']) if pd.notna(row['URL']) else None,
            'priceUSD': float(row['Price USD']) if pd.notna(row['Price USD']) else 0,
            'licenseType': str(row['License Type'])
        }
        tools_data.append(tool)
    
    # เขียนไฟล์ JSON
    with open('ai_tools_data.json', 'w', encoding='utf-8') as f:
        json.dump(tools_data, f, ensure_ascii=False, indent=2)
        
    print(f"Successfully converted {len(tools_data)} tools to JSON")
    
except Exception as e:
    print(f"Error: {str(e)}")
    sys.exit(1)
`;

    // เขียน Python script ลงไฟล์
    fs.writeFileSync('convert_excel.py', pythonScript);
    
    // รัน Python script
    execSync('cd /app && python3 convert_excel.py', { stdio: 'inherit' });
    
    // อ่าน JSON ที่สร้างขึ้น
    const jsonData = JSON.parse(fs.readFileSync('/app/ai_tools_data.json', 'utf-8'));
    
    console.log(`Loading ${jsonData.length} AI tools into database...`);
    
    // เตรียมข้อมูลสำหรับ database
    const aiToolsData: InsertAITool[] = jsonData.map((tool: any) => ({
      toolId: tool.toolId,
      toolName: tool.toolName,
      category: tool.category,
      description: tool.description,
      url: tool.url,
      priceUSD: tool.priceUSD || 0,
      priceTHB: (tool.priceUSD || 0) * USD_TO_THB_RATE,
      licenseType: tool.licenseType,
      tags: getTags(tool.category, tool.toolName),
      rating: Math.random() * 5, // Random rating for demo
      reviewCount: Math.floor(Math.random() * 1000),
      isPopular: Math.random() > 0.8 ? 1 : 0, // 20% chance of being popular
      isFeatured: Math.random() > 0.9 ? 1 : 0, // 10% chance of being featured
      active: 1,
    }));
    
    // Import เป็น batch เพื่อประสิทธิภาพ
    const batchSize = 100;
    let imported = 0;
    
    for (let i = 0; i < aiToolsData.length; i += batchSize) {
      const batch = aiToolsData.slice(i, i + batchSize);
      try {
        await storage.bulkCreateAITools(batch);
        imported += batch.length;
        console.log(`Imported ${imported}/${aiToolsData.length} tools...`);
      } catch (error) {
        console.error(`Error importing batch ${i}-${i + batchSize}:`, error);
        // Continue with next batch
      }
    }
    
    console.log(`Successfully imported ${imported} AI tools!`);
    
    // ลบไฟล์ temporary
    fs.unlinkSync('/app/convert_excel.py');
    fs.unlinkSync('/app/ai_tools_data.json');
    
  } catch (error) {
    console.error('Error importing AI tools:', error);
    throw error;
  }
}

// Helper function to generate tags based on category and name
function getTags(category: string, toolName: string): string[] {
  const tags: string[] = [];
  
  // Add category-based tags
  switch (category.toLowerCase()) {
    case 'category a':
      tags.push('automation', 'productivity');
      break;
    case 'category b':
      tags.push('analysis', 'data');
      break;
    case 'category c':
      tags.push('creative', 'content');
      break;
    default:
      tags.push('ai', 'software');
  }
  
  // Add tags based on tool name
  const nameLower = toolName.toLowerCase();
  if (nameLower.includes('ai') || nameLower.includes('artificial')) tags.push('ai');
  if (nameLower.includes('chat') || nameLower.includes('bot')) tags.push('chatbot');
  if (nameLower.includes('image') || nameLower.includes('photo')) tags.push('image');
  if (nameLower.includes('text') || nameLower.includes('writing')) tags.push('text');
  if (nameLower.includes('video')) tags.push('video');
  if (nameLower.includes('audio') || nameLower.includes('voice')) tags.push('audio');
  
  return tags;
}

// Export function for manual use
export { importAIToolsFromExcel as importAITools };
#!/usr/bin/env tsx
/**
 * Supabase 스키마 자동 생성 스크립트
 * 
 * 주의: Supabase는 보안상의 이유로 REST API를 통해 DDL을 실행할 수 없습니다.
 * 이 스크립트는 SQL을 출력하므로, Supabase 대시보드에서 직접 실행해야 합니다.
 */

import 'dotenv/config';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const schemaPath = resolve(process.cwd(), 'supabase', 'schema.sql');

try {
  const schemaSQL = readFileSync(schemaPath, 'utf-8');
  
  console.log('📋 Supabase 스키마 SQL:');
  console.log('');
  console.log('─'.repeat(80));
  console.log(schemaSQL);
  console.log('─'.repeat(80));
  console.log('');
  console.log('📝 다음 단계:');
  console.log('');
  console.log('1. Supabase 대시보드 열기:');
  console.log('   https://supabase.com/dashboard/project/qkwhgkejnjjxrgixtdan');
  console.log('');
  console.log('2. 왼쪽 메뉴에서 "SQL Editor" 클릭');
  console.log('');
  console.log('3. "New query" 버튼 클릭');
  console.log('');
  console.log('4. 위의 SQL을 복사해서 붙여넣기');
  console.log('');
  console.log('5. "Run" 버튼 클릭 (또는 Ctrl+Enter)');
  console.log('');
  console.log('6. 스키마 생성 확인:');
  console.log('   npx tsx scripts/test-supabase.ts');
  console.log('');
} catch (error) {
  console.error('❌ Error reading schema file:', error);
  process.exit(1);
}








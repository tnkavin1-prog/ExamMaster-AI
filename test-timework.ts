import { generateQuestion } from './src/reasoning/engine/generate';
import './src/reasoning/engine/generators';

async function test() {
  try {
    const q = await generateQuestion('v.arithmetic.time_work', 12345);
    console.log('SUCCESS');
    console.log('  Prompt:', String(q.prompt).substring(0, 80) || 'N/A');
    console.log('  Answer:', q.options.find(o => o.id === q.correctOptionId)?.text || 'N/A');
    console.log('  Hash:', String(q.structuralHash).substring(0, 16) || 'N/A');
  } catch (e) {
    console.log('ERROR:', (e as Error).message);
  }
}
test().catch(console.error);
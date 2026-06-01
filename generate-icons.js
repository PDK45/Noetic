// generate-icons.js — Run with Node.js to resize the icon into all required sizes.
// Usage: node generate-icons.js
// Requires: npm install sharp
// Or just copy/rename the icon128.png manually to the icons/ folder.

const fs   = require('fs');
const path = require('path');

// This script assumes you already have icons/icon128.png
// It uses sharp to create the other sizes.
// If you don't have sharp, just manually copy the icon to:
//   icons/icon16.png, icons/icon32.png, icons/icon48.png, icons/icon128.png

try {
  const sharp = require('sharp');
  const sizes = [16, 32, 48, 128];
  const src   = path.join(__dirname, 'icons', 'icon128.png');

  if (!fs.existsSync(src)) {
    console.error('❌ icons/icon128.png not found. Please add your icon first.');
    process.exit(1);
  }

  Promise.all(
    sizes.map((size) =>
      sharp(src)
        .resize(size, size)
        .toFile(path.join(__dirname, 'icons', `icon${size}.png`))
        .then(() => console.log(`✅ Generated icon${size}.png`))
    )
  ).then(() => {
    console.log('\n🎉 All icons generated successfully!');
  });

} catch {
  console.log('⚠️  sharp not available. Manually place these files in the icons/ folder:');
  console.log('   icons/icon16.png');
  console.log('   icons/icon32.png');
  console.log('   icons/icon48.png');
  console.log('   icons/icon128.png');
  console.log('\nYou can resize icon128.png using any image editor or online tool.');
}

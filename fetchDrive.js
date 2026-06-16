async function main() {
  const fs = await import('node:fs/promises');
  const response = await fetch(
    'https://drive.google.com/drive/folders/1kWGyfLqSQQ1INFGC7ekwcvA92f6xIiVC?usp=sharing',
  );

  if (!response.ok) {
    throw new Error(`Google Drive request failed: ${response.status}`);
  }

  await fs.writeFile('drive.html', await response.text());
  console.log('Saved to drive.html');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

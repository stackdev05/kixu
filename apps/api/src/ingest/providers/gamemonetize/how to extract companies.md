// 1. Collect the data
const companies = [...document.querySelectorAll('#dvCategoryPlace [id^="company="]')]
  .map(el => ({
    slug: el.id.replace('company=', ''),
    name: el.title
  }));

// 2. Convert to JSON string
const jsonStr = JSON.stringify(companies, null, 2);

// 3. Create a temporary link to download
const blob = new Blob([jsonStr], { type: "application/json" });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = "companies.json"; // name of the file
document.body.appendChild(a);
a.click();

// 4. Cleanup
document.body.removeChild(a);
URL.revokeObjectURL(url);
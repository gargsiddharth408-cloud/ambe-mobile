const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

menuBtn.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("show");
  menuBtn.setAttribute("aria-expanded", String(isOpen));
  menuBtn.textContent = isOpen ? "✕" : "☰";
});

navLinks.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("show");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.textContent = "☰";
  });
});

const filterButtons = document.querySelectorAll(".filter-btn");
const productCards = document.querySelectorAll(".product-card");

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    const selected = button.dataset.filter;

    filterButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");

    productCards.forEach(card => {
      const match = selected === "all" || card.dataset.brand === selected;
      card.style.display = match ? "" : "none";
    });
  });
});

console.log("AMBE MOBILE LUXURY EDITION READY");

// MAA AMBE MOBILE - FINANCE ENQUIRY FORM
(function(){
const btn=document.getElementById('financeEnquiryBtn');
if(!btn || document.getElementById('financeModal')) return;

const style=document.createElement('style');
style.textContent=`
#financeModal{display:none;position:fixed;inset:0;z-index:99999;background:#000d;align-items:center;justify-content:center;padding:16px}
#financeModal .finance-box{width:100%;max-width:480px;background:#17120b;border:1px solid #e9bd55;border-radius:20px;padding:24px;color:#fff;max-height:90vh;overflow:auto}
#financeModal h2{color:#f5cb70;text-align:center}
#financeModal input,#financeModal textarea{width:100%;padding:14px;margin:9px 0;background:#080808;color:white;border:1px solid #a98a45;border-radius:9px;font-size:16px}
#financeModal button{padding:13px 20px;border:0;border-radius:30px;background:#e9bd55;color:#17120b;font-weight:bold;margin:8px 5px;cursor:pointer}
#financeModal .close-finance{background:#444;color:white}
#financeMsg{color:#f5cb70}
`;
document.head.appendChild(style);

const modal=document.createElement('div');
modal.id='financeModal';
modal.innerHTML=`
<div class="finance-box">
<h2>Chola Finance Enquiry</h2>
<p>अपनी जानकारी भरें। हमारी टीम आपसे संपर्क करेगी।</p>
<form id="financeForm">
<input name="name" placeholder="आपका नाम" maxlength="80" required>
<input name="phone" type="tel" inputmode="numeric" placeholder="10 अंकों का मोबाइल नंबर" maxlength="10" required>
<input name="model" placeholder="कौन सा मोबाइल चाहिए?" maxlength="100" required>
<textarea name="message" placeholder="कोई जानकारी या सवाल (वैकल्पिक)" maxlength="500" rows="3"></textarea>
<button type="submit">Submit Enquiry</button>
<button type="button" class="close-finance" id="closeFinance">बंद करें</button>
<p id="financeMsg"></p>
</form>
</div>`;
document.body.appendChild(modal);

btn.addEventListener('click',e=>{
e.preventDefault();
modal.style.display='flex';
});
document.getElementById('closeFinance').onclick=()=>modal.style.display='none';
modal.addEventListener('click',e=>{
if(e.target===modal)modal.style.display='none';
});

document.getElementById('financeForm').addEventListener('submit',async e=>{
e.preventDefault();
const form=e.currentTarget;
const data=Object.fromEntries(new FormData(form).entries());
const msg=document.getElementById('financeMsg');
if(!/^[0-9]{10}$/.test(data.phone)){
msg.textContent='कृपया सही 10 अंकों का नंबर डालें।';
return;
}
const submit=form.querySelector('[type="submit"]');
submit.disabled=true;
msg.textContent='Enquiry भेजी जा रही है...';
try{
const text = [
'Chola Finance Enquiry',
'नाम: ' + data.name,
'मोबाइल: ' + data.phone,
'मॉडल: ' + data.model,
'सवाल: ' + (data.message || 'कोई नहीं')
].join('\n');

const url = 'https://wa.me/919784943426?text=' + encodeURIComponent(text);
window.open(url, '_blank', 'noopener');
msg.textContent='WhatsApp खुल रहा है। वहाँ Send दबाकर Enquiry भेजें।';
form.reset();
}catch(err){
msg.textContent=err.message;
}finally{
submit.disabled=false;
}
});
})();

// MAA AMBE MOBILE - DATABASE PRODUCT LOADER
async function loadDatabaseProducts() {
  const grid = document.querySelector('.products-grid');
  if (!grid) return;

  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Products API unavailable');

    const products = await response.json();
    if (!Array.isArray(products)) throw new Error('Invalid product data');

    const fragment = document.createDocumentFragment();

    products.forEach(product => {
      const card = document.createElement('article');
      card.className = 'product-card';
      card.dataset.brand = product.brand || '';

      if (product.image) {
        const img = document.createElement('img');
        img.className = 'product-photo';
        img.src = product.image;
        img.alt = product.name || 'Mobile product';
        img.loading = 'lazy';
        card.appendChild(img);
      } else {
        const icon = document.createElement('div');
        icon.className = 'product-icon';
        icon.textContent = '📱';
        card.appendChild(icon);
      }

      const name = document.createElement('h3');
      name.textContent = product.name || 'Product';
      card.appendChild(name);

      const description = document.createElement('p');
      description.textContent = product.description || '';
      card.appendChild(description);

      const price = document.createElement('p');
      price.className = 'price';
      price.textContent = product.price || 'कीमत के लिए संपर्क करें';
      card.appendChild(price);

      const link = document.createElement('a');
      link.className = 'small-btn';
      link.href = 'https://wa.me/919784943426?text=' +
        encodeURIComponent(product.name + ' ki jankari chahiye');
      link.textContent = 'जानकारी लें';
      card.appendChild(link);

      fragment.appendChild(card);
    });

    grid.replaceChildren(fragment);

    document.querySelectorAll('.filter-btn').forEach(button => {
      button.addEventListener('click', () => {
        const selected = button.dataset.filter;
        document.querySelectorAll('.filter-btn').forEach(btn =>
          btn.classList.toggle('active', btn === button)
        );

        grid.querySelectorAll('.product-card').forEach(card => {
          card.style.display =
            selected === 'all' || card.dataset.brand === selected ? '' : 'none';
        });
      });
    });

    console.log('DATABASE PRODUCTS LOADED:', products.length);
  } catch (error) {
    console.warn('Database products unavailable; showing existing products.', error);
  }
}

loadDatabaseProducts();

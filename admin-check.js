
const $=id=>document.getElementById(id);

async function showDashboard(){
 $('login').classList.add('hidden');
 $('dashboard').classList.remove('hidden');
 await loadEnquiries();
 await loadProducts();
}

$('loginForm').onsubmit=async e=>{
 e.preventDefault();
 $('msg').textContent='Checking...';
 try{
  const r=await fetch('/api/login',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({password:$('password').value})
  });
  const d=await r.json();
  if(!r.ok) throw Error(d.error||'Login failed');
  $('password').value='';
  showDashboard();
 }catch(err){$('msg').textContent=err.message;}
};

async function loadEnquiries(){
 try{
  const r=await fetch('/api/finance-enquiries');
  if(r.status===401){$('dashboard').classList.add('hidden');$('login').classList.remove('hidden');return;}
  if(!r.ok)throw Error('Enquiries load nahi hui');
  const data=await r.json();
  $('count').textContent='Total Enquiries: '+data.length;
  $('list').innerHTML='';
  if(!data.length){$('list').textContent='Abhi koi Finance Enquiry nahi hai.';return;}
  data.forEach(x=>{
   const div=document.createElement('div');
   div.className='item';
   const p=document.createElement('p');
   p.textContent='Name: '+x.name+' | Phone: '+x.phone;
   const m=document.createElement('p');
   m.textContent='Mobile: '+x.model;
   const note=document.createElement('p');
   note.textContent='Message: '+(x.message||'None');
   const date=document.createElement('small');
   date.textContent='Date: '+x.created_at;
   const select=document.createElement('select');
   ['Pending','Contacted','Approved','Rejected'].forEach(s=>{
    const o=document.createElement('option');
    o.value=s;o.textContent=s;
    if(s===x.status)o.selected=true;
    select.appendChild(o);
   });
   select.onchange=async()=>{
    try{
     const res=await fetch('/api/finance-enquiries/'+x.id,{
      method:'PATCH',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({status:select.value})
     });
     if(!res.ok)throw Error('Update failed');
     alert('Status Updated');
    }catch(e){alert(e.message);loadEnquiries();}
   };
   const call=document.createElement('a');
   call.href='tel:'+x.phone;
   call.textContent='Call Customer';
   call.style.color='#ffbd45';
   div.append(p,m,note,date,document.createElement('br'),select,document.createElement('br'),call);
   $('list').appendChild(div);
  });
 }catch(e){$('list').textContent=e.message;}
}


async function loadProducts(){
 const box=$('productList');
 box.textContent='Loading products...';
 try{
  const r=await fetch('/api/products');
  if(!r.ok)throw Error('Products load nahi hue');
  const data=await r.json();
  box.innerHTML='';
  if(!data.length){box.textContent='Abhi koi product nahi hai.';return;}
  data.forEach(x=>{
   const div=document.createElement('div');
   div.className='item';
   const title=document.createElement('h3');
   title.textContent=x.name+' ('+x.brand+')';
   const desc=document.createElement('p');
   desc.textContent=x.description||'';
   const price=document.createElement('p');
   price.textContent='Price: '+x.price;
   const img=document.createElement('small');
   img.textContent='Image: '+(x.image||'No image');
   const edit=document.createElement('button');
   edit.textContent='Edit';
   edit.onclick=()=>{
    $('productId').value=x.id;
    $('pName').value=x.name;
    $('pBrand').value=x.brand;
    $('pDescription').value=x.description||'';
    $('pPrice').value=x.price||'कीमत के लिए संपर्क करें';
    $('pImage').value=x.image||'';
    $('saveProductBtn').textContent='Update Product';
    $('productMsg').textContent='Editing: '+x.name;
    window.scrollTo({top:0,behavior:'smooth'});
   };
   const del=document.createElement('button');
   del.textContent='Delete';
   del.style.marginLeft='8px';
   del.onclick=async()=>{
    if(!confirm('Delete '+x.name+'?'))return;
    try{
     const res=await fetch('/api/products/'+x.id,{method:'DELETE'});
     if(!res.ok)throw Error('Delete failed');
     loadProducts();
    }catch(e){alert(e.message);}
   };
   div.append(title,desc,price,img,document.createElement('br'),edit,del);
   box.appendChild(div);
  });
 }catch(e){box.textContent=e.message;}
}

$('pImageFile').addEventListener('change',()=>{
 const file=$('pImageFile').files[0];
 const preview=$('pImagePreview');
 if(!file){preview.style.display='none';preview.removeAttribute('src');return;}
 if(!file.type.startsWith('image/')){
  preview.style.display='none';
  $('productMsg').textContent='कृपया सही Image चुनें';
  return;
 }
 preview.src=URL.createObjectURL(file);
 preview.style.display='block';
 $('productMsg').textContent='Photo Preview तैयार है';
});

async function uploadProductImage(){
 const file=$('pImageFile').files[0];
 if(!file){$('productMsg').textContent='पहले Gallery से फोटो चुनें';return;}
 const form=new FormData();
 form.append('image',file);
 $('productMsg').textContent='फोटो Upload हो रही है...';
 try{
  const r=await fetch('/api/upload-image',{method:'POST',body:form});
  const result=await r.json();
  if(!r.ok)throw Error(result.error||'Upload failed');
  $('pImage').value=result.image;
  $('productMsg').textContent='फोटो Upload सफल! अब Product Save करें।';
 }catch(err){
  $('productMsg').textContent=err.message;
 }
}

function resetProductForm(){
 $('productForm').reset();
 $('productId').value='';
 $('pPrice').value='कीमत के लिए संपर्क करें';
 $('saveProductBtn').textContent='Add Product';
 $('productMsg').textContent='';
}

$('productForm').onsubmit=async e=>{
 e.preventDefault();
 const id=$('productId').value;
 const data={
  name:$('pName').value.trim(),
  brand:$('pBrand').value.trim(),
  description:$('pDescription').value.trim(),
  price:$('pPrice').value.trim()||'कीमत के लिए संपर्क करें',
  image:$('pImage').value.trim()
 };
 try{
  const r=await fetch(id?'/api/products/'+id:'/api/products',{
   method:id?'PUT':'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify(data)
  });
  const result=await r.json();
  if(!r.ok)throw Error(result.error||'Save failed');
  $('productMsg').textContent=id?'Product updated!':'Product added!';
  resetProductForm();
  loadProducts();
 }catch(err){$('productMsg').textContent=err.message;}
};

async function logout(){
 await fetch('/api/logout',{method:'POST'});
 $('dashboard').classList.add('hidden');
 $('login').classList.remove('hidden');
 $('msg').textContent='Logged out';
}
(async()=>{
 try{
  const r=await fetch('/api/session');
  const d=await r.json();
  if(d.logged_in)showDashboard();
 }catch(e){}
})();

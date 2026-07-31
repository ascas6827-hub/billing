let rows = [];
let rowId = 0;

function fmt(n){
  if(isNaN(n)) n = 0;
  return '₹' + n.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2});
}

function addRow(desc='', qty=1, rate=''){
  const id = 'r' + (rowId++);
  rows.push({id, desc, qty, rate});
  render();
}

function removeRow(id){
  rows = rows.filter(r => r.id !== id);
  render();
}

function updateRow(id, field, value){
  const row = rows.find(r => r.id === id);
  if(row) row[field] = value;
  render(false); // don't rebuild inputs, just recompute totals to preserve focus
}

function getRates(){
  return {
    purchaseGstRate: parseFloat(document.getElementById('purchaseGstRate').value) || 0,
    marginRate: parseFloat(document.getElementById('marginRate').value) || 0,
    sellingGstRate: parseFloat(document.getElementById('sellingGstRate').value) || 0,
  };
}

function computeRow(row, rates){
  const purchaseRate = parseFloat(row.rate) || 0;
  const qty = parseFloat(row.qty) || 0;
  // Purchase GST is informational only (purchase-side record) — it does NOT feed into the selling chain.
  const purchaseGst = purchaseRate * (rates.purchaseGstRate/100);
  const rateWithGst = purchaseRate + purchaseGst;
  // Selling rate is built off the plain Purchase Rate, not the GST-included rate.
  const sellingRate = purchaseRate * (1 + rates.marginRate/100);
  const sellingGst = sellingRate * (rates.sellingGstRate/100);
  const finalSellingRate = sellingRate + sellingGst;
  const amount = (finalSellingRate * qty) + (purchaseGst * qty);
  return {purchaseRate, qty, purchaseGst, rateWithGst, sellingRate, sellingGst, finalSellingRate, amount};
}

function render(rebuild=true){
  const rates = getRates();
  if(rebuild){
    const tbody = document.getElementById('rowsBody');
    tbody.innerHTML = '';
    rows.forEach(row => {
      const tr = document.createElement('tr');
      tr.id = 'row-' + row.id;
      tr.innerHTML = `
        <td><input class="desc-input" value="${row.desc}" placeholder="Item description" oninput="updateRow('${row.id}','desc',this.value)"></td>
        <td><input class="qty-input" type="number" value="${row.qty}" min="0" oninput="updateRow('${row.id}','qty',this.value)"></td>
        <td><input class="rate-input" type="number" value="${row.rate}" min="0" placeholder="0.00" oninput="updateRow('${row.id}','rate',this.value)"></td>
        <td class="c-gst"></td>
        <td class="c-withgst"></td>
        <td class="stage c-selling"></td>
        <td class="c-sgst"></td>
        <td class="col-final c-final"></td>
        <td class="c-amount"></td>
        <td><button class="remove-btn" onclick="removeRow('${row.id}')" title="Remove item">✕</button></td>
      `;
      tbody.appendChild(tr);
    });
  }

  let totPurchase=0, totPurchaseGst=0, totSelling=0, totSellingGst=0, totFinal=0;

  rows.forEach(row => {
    const c = computeRow(row, rates);
    const tr = document.getElementById('row-' + row.id);
    if(tr){
      tr.querySelector('.c-gst').textContent = fmt(c.purchaseGst);
      tr.querySelector('.c-withgst').textContent = fmt(c.rateWithGst);
      tr.querySelector('.c-selling').textContent = fmt(c.sellingRate);
      tr.querySelector('.c-sgst').textContent = fmt(c.sellingGst);
      tr.querySelector('.c-final').textContent = fmt(c.finalSellingRate);
      tr.querySelector('.c-amount').textContent = fmt(c.amount);
    }
    totPurchase += c.purchaseRate * c.qty;
    totPurchaseGst += c.purchaseGst * c.qty;
    totSelling += c.sellingRate * c.qty;
    totSellingGst += c.sellingGst * c.qty;
    totFinal += c.amount;
  });

  const grandTotal = totFinal;

  document.getElementById('totPurchase').textContent = fmt(totPurchase);
  document.getElementById('totPurchaseGst').textContent = fmt(totPurchaseGst);
  document.getElementById('totSelling').textContent = fmt(totSelling);
  document.getElementById('totSellingGst').textContent = fmt(totSellingGst);
  document.getElementById('totFinal').textContent = fmt(grandTotal);
}

function newBill(){
  if(!confirm('Clear this bill and start a new one?')) return;
  rows = [];
  rowId = 0;
  document.getElementById('customer').value = '';
  const now = new Date();
  document.getElementById('billNo').value = 'HA-' + now.getTime().toString().slice(-6);
  addRow();
}

// rate strip changes recompute everything
['purchaseGstRate','marginRate','sellingGstRate'].forEach(id=>{
  document.getElementById(id).addEventListener('input', ()=>render(false));
});

// init
document.getElementById('billDate').valueAsDate = new Date();
addRow('Smart Switch (Wi-Fi, 2 Module)', 4, 850);
addRow('Motion Sensor', 2, 620);
addRow('Hub / Gateway', 1, 3200);
render();
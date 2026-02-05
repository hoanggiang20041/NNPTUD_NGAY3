const API_URL = 'https://api.escuelajs.co/api/v1/products';
let products = [];
let filteredProducts = [];
let currentPage = 1;
let sortDir = { id: 'asc', title: 'asc', price: 'asc' };

async function fetchData() {
    try {
        const res = await fetch(API_URL);
        products = await res.json();
        filteredProducts = [...products];
        renderTable();
    } catch (err) { console.error(err); }
}

function renderTable() {
    const size = parseInt(document.getElementById('pageSize').value);
    const start = (currentPage - 1) * size;
    const paginatedItems = filteredProducts.slice(start, start + size);

    document.getElementById('productTableBody').innerHTML = paginatedItems.map(item => `
        <tr class="product-row" title="Mô tả: ${item.description}" onclick="showDetail(${item.id})">
            <td>#${item.id}</td>
            <td class="fw-bold">${item.title}</td>
            <td class="text-primary fw-bold">$${item.price}</td>
            <td>${item.category?.name || 'N/A'}</td>
            <td><img src="${item.images[0]}" class="thumbnail" onerror="this.src='https://via.placeholder.com/50'"></td>
        </tr>
    `).join('');
    renderPagination(size);
}

function renderPagination(size) {
    const totalPages = Math.ceil(filteredProducts.length / size);
    let html = '';
    for(let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `<li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changePage(${i})">${i}</a></li>`;
        }
    }
    document.getElementById('pagination').innerHTML = html;
}

function changePage(p) { currentPage = p; renderTable(); }
function resetPage() { currentPage = 1; renderTable(); }

document.getElementById('searchInput').addEventListener('input', (e) => {
    filteredProducts = products.filter(p => p.title.toLowerCase().includes(e.target.value.toLowerCase()));
    currentPage = 1;
    renderTable();
});

function sortData(key) {
    const dir = sortDir[key] === 'asc' ? 1 : -1;
    filteredProducts.sort((a, b) => (a[key] > b[key] ? 1 : -1) * dir);
    sortDir[key] = sortDir[key] === 'asc' ? 'desc' : 'asc';
    renderTable();
}

// HIỂN THỊ CHI TIẾT VỚI TẤT CẢ CÁC TRƯỜNG ĐỂ SỬA
async function showDetail(id) {
    const item = products.find(p => p.id === id);
    if(!item) return;

    document.getElementById('detailModalContent').innerHTML = `
        <div class="modal-header"><h5>Chỉnh sửa Sản phẩm #${item.id}</h5><button class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
            <div class="mb-2"><label class="small fw-bold">Title</label><input type="text" id="editTitle" class="form-control" value="${item.title}"></div>
            <div class="mb-2"><label class="small fw-bold">Price ($)</label><input type="number" id="editPrice" class="form-control" value="${item.price}"></div>
            <div class="mb-2"><label class="small fw-bold">Description</label><textarea id="editDesc" class="form-control" rows="3">${item.description}</textarea></div>
            <div class="mb-2"><label class="small fw-bold">Category ID</label><input type="number" id="editCatId" class="form-control" value="${item.category?.id || 1}"></div>
            <div class="mb-2"><label class="small fw-bold">Image URL</label><input type="url" id="editImage" class="form-control" value="${item.images[0]}"></div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-warning w-100 fw-bold" onclick="updateProduct(${item.id})">Lưu tất cả thay đổi (PUT)</button>
        </div>`;
    new bootstrap.Modal('#detailModal').show();
}

// CẬP NHẬT ĐẦY ĐỦ CÁC TRƯỜNG
async function updateProduct(id) {
    const payload = {
        title: document.getElementById('editTitle').value,
        price: Number(document.getElementById('editPrice').value),
        description: document.getElementById('editDesc').value,
        categoryId: Number(document.getElementById('editCatId').value),
        images: [document.getElementById('editImage').value] // Mảng ảnh
    };

    try {
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            alert('Cập nhật đầy đủ thành công!');
            bootstrap.Modal.getInstance(document.getElementById('detailModal')).hide();
            fetchData(); // Load lại từ server để đồng bộ
        } else {
            const err = await res.json();
            alert("Lỗi 400: Dữ liệu không hợp lệ hoặc ID hỏng.");
        }
    } catch (e) { console.error(e); }
}

document.getElementById('createForm').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
        title: fd.get('title'),
        price: Number(fd.get('price')),
        description: fd.get('description'),
        categoryId: Number(fd.get('categoryId')),
        images: [fd.get('images')]
    };

    const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (res.ok) {
        alert('Tạo sản phẩm thành công!');
        bootstrap.Modal.getInstance(document.getElementById('createModal')).hide();
        e.target.reset();
        fetchData();
    }
};

function exportCSV() {
    const size = parseInt(document.getElementById('pageSize').value);
    const viewData = filteredProducts.slice((currentPage-1)*size, currentPage*size);
    const headers = ["ID", "Tiêu đề", "Giá ($)", "Danh mục", "Mô tả", "Link hình ảnh"];

    const csvRows = viewData.map(p => [
        p.id,
        `"${p.title.replace(/"/g, '""')}"`,
        p.price,
        `"${p.category?.name || 'N/A'}"`,
        `"${p.description.replace(/"/g, '""').replace(/\n/g, ' ')}"`,
        `"${p.images.join(' | ')}"`
    ].join(","));

    const csvContent = "\ufeff" + headers.join(",") + "\n" + csvRows.join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }));
    link.download = `Export_Full_Data.csv`;
    link.click();
}

fetchData();
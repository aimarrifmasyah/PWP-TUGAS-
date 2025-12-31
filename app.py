from flask import Flask, render_template, jsonify, abort, send_from_directory, request, session, redirect, url_for, flash
from config import Config
import os
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

app = Flask(__name__)
app.config.from_object(Config)

# Inisialisasi SQLAlchemy
db = SQLAlchemy(app)

# Serve assets folder at /assets/
@app.route('/assets/<path:filename>')
def assets(filename):
    return send_from_directory(os.path.join(app.root_path, 'assets'), filename)

# Model Product untuk database
class Product(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(255), unique=True, nullable=False)
    name = db.Column(db.String(255), nullable=False)
    price_int = db.Column(db.Integer, default=0)
    price_text = db.Column(db.String(64), default='')
    image = db.Column(db.String(300), default='')
    images = db.Column(db.Text, default='')  # simpan comma-separated
    description = db.Column(db.Text, default='')

    def to_dict(self):
        return {
            'id': self.id,
            'slug': self.slug,
            'name': self.name,
            'price': self.price_text,
            'price_int': self.price_int,
            'image': self.image,
            'images': [s for s in (self.images or '').split(',') if s],
            'description': self.description
        }

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_safe_dict(self):
        return {'id': self.id, 'name': self.name, 'email': self.email}

# Removed in-memory PRODUCTS fallback — app now uses DB-only source

# Helper to find product by slug — use DB only
def find_product_by_slug(slug):
    try:
        p = Product.query.filter_by(slug=slug).first()
        return p.to_dict() if p else None
    except Exception:
        return None

@app.route('/')
def index():
    # Ambil semua produk dari database (bisa kosong)
    try:
        products = [p.to_dict() for p in Product.query.all()]
    except Exception:
        products = []
    return render_template('index.html', products=products)

@app.route('/product/<slug>')
def product_detail(slug):
    product = find_product_by_slug(slug)
    if not product:
        abort(404)
    return render_template('detail.html', product=product)

@app.route('/api/product/<slug>')
def api_product(slug):
    product = find_product_by_slug(slug)
    if not product:
        return jsonify({'ok': False, 'error': 'Not found'}), 404
    return jsonify({'ok': True, 'product': product})

@app.route('/api/products')
def api_products():
    products = [p.to_dict() for p in Product.query.all()]
    return jsonify({'ok': True, 'products': products})

@app.route('/checkout')
def checkout_page():
    return render_template('checkout.html')

@app.route('/payment')
def payment_page():
    return render_template('payment.html')

@app.route('/login', methods=['GET','POST'], endpoint='login')
def login_page():
    if request.method == 'POST':
        email = request.form.get('email','').strip().lower()
        password = request.form.get('password','')
        user = User.query.filter_by(email=email).first()
        if user and user.check_password(password):
            session['user_id'] = user.id
            flash('Login berhasil', 'success')
            return redirect(url_for('index'))
        flash('Email atau password salah', 'danger')
        return redirect(url_for('login'))
    return render_template('login.html')

@app.route('/register', methods=['GET','POST'], endpoint='register')
def register_page():
    if request.method == 'POST':
        name = request.form.get('name','').strip()
        email = request.form.get('email','').strip().lower()
        password = request.form.get('password','')
        confirm = request.form.get('confirm_password','')
        if not name or not email or not password:
            flash('Semua field harus diisi', 'danger')
            return redirect(url_for('register'))
        if password != confirm:
            flash('Password tidak cocok', 'danger')
            return redirect(url_for('register'))
        if User.query.filter_by(email=email).first():
            flash('Email sudah terdaftar', 'danger')
            return redirect(url_for('register'))
        user = User(name=name, email=email)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        session['user_id'] = user.id
        flash('Registrasi berhasil', 'success')
        return redirect(url_for('index'))
    return render_template('registrasi.html')

@app.route('/logout')
def logout():
    session.pop('user_id', None)
    flash('Anda berhasil logout', 'success')
    return redirect(url_for('index'))

@app.route('/profile', methods=['GET','POST'], endpoint='profile')
def profile():
    user_id = session.get('user_id')
    if not user_id:
        flash('Silakan login untuk mengakses profil.', 'danger')
        return redirect(url_for('login'))
    user = User.query.get(user_id)
    if request.method == 'POST':
        name = request.form.get('name','').strip()
        current = request.form.get('current_password','')
        newpw = request.form.get('new_password','')
        confirm = request.form.get('confirm_password','')
        if not name:
            flash('Nama tidak boleh kosong.', 'danger')
            return redirect(url_for('profile'))
        user.name = name
        if newpw:
            # require current password to change
            if not user.check_password(current):
                flash('Password saat ini salah.', 'danger')
                return redirect(url_for('profile'))
            if newpw != confirm:
                flash('Konfirmasi password tidak cocok.', 'danger')
                return redirect(url_for('profile'))
            user.set_password(newpw)
        db.session.commit()
        flash('Profil berhasil diperbarui.', 'success')
        return redirect(url_for('profile'))
    return render_template('profile.html', user=user)

@app.route('/order/<order_id>')
def order_detail_page(order_id):
    return render_template('order_detail.html', order_id=order_id)

@app.context_processor
def inject_user():
    user_id = session.get('user_id')
    if not user_id:
        return {'current_user': None}
    try:
        user = User.query.get(user_id)
        return {'current_user': user}
    except Exception:
        # DB not available or error occurred during query
        return {'current_user': None}

@app.route('/db-test')
def db_test():
    # Test koneksi DB (gunakan SQLAlchemy engine)
    try:
        res = db.session.execute(text('SELECT 1')).scalar()
        return jsonify({'ok': True, 'result': int(res)})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)}), 500

@app.cli.command('db-test')
def db_test_cli():
    """CLI command to test database connectivity and exit with code 0 on success."""
    try:
        res = db.session.execute(text('SELECT 1')).scalar()
        print('DB test OK:', int(res))
    except Exception as e:
        print('DB test failed:', str(e))
        raise SystemExit(1)

# CLI commands untuk inisialisasi dan seed
@app.cli.command('init-db')
def init_db():
    db.create_all()
    print('Tabel database telah dibuat.')

@app.cli.command('seed-db')
def seed_db():
    samples = [
        {'slug':'tenda-outdoor','name':'Tenda Outdoor','price_text':'Rp 400.000','price_int':400000,'image':'/assets/tenda.png','images':'/assets/tenda.png,/assets/tenda_hover.png,/assets/tenda_3.png','description':'Tenda dome kapasitas 4 orang'},
        {'slug':'sepatu-trekking-anti-selip','name':'Sepatu Trekking Anti Selip','price_text':'Rp 600.000','price_int':600000,'image':'/assets/sepatu.png','images':'/assets/sepatu.png,/assets/sepatu_hover.png','description':'Sepatu dengan teknologi sol Vibram'},
        {'slug':'ransel-gunung-eksplorer-60l','name':'Ransel Gunung Eksplorer 60L','price_text':'Rp 1.200.000','price_int':1200000,'image':'/assets/carrier.png','images':'/assets/carrier.png,/assets/carrier_hover.png','description':'Carrier kapasitas 60 liter'}
    ]
    for s in samples:
        exists = Product.query.filter_by(slug=s['slug']).first()
        if not exists:
            p = Product(slug=s['slug'], name=s['name'], price_int=s['price_int'], price_text=s['price_text'], image=s['image'], images=s['images'], description=s['description'])
            db.session.add(p)

    # Tambahkan sample admin user jika belum ada
    admin = User.query.filter_by(email='admin@mountgear.test').first()
    if not admin:
        admin = User(name='Admin', email='admin@mountgear.test')
        admin.set_password('password123')
        db.session.add(admin)

    db.session.commit()
    print('Seed data telah dimasukkan jika belum ada.')

if __name__ == '__main__':
    app.run(debug=True)

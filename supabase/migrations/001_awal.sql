-- Camp 2: Skema awal database Takar (products, transactions, transaction_items)
-- Jalankan file ini di SQL Editor Supabase.

-- ---------- Tabel ----------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nama text not null,
  kategori text not null,
  harga integer not null check (harga >= 0),
  hpp integer check (hpp is null or hpp >= 0),
  stok integer not null default 0 check (stok >= 0),
  ilustrasi text not null,
  dibuat_pada timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nomor integer not null,
  jenis text not null check (jenis in ('Makan di sini', 'Bawa pulang')),
  nama_pembeli text,
  total integer not null check (total >= 0),
  total_hpp integer not null check (total_hpp >= 0),
  uang_diterima integer not null check (uang_diterima >= 0),
  dibuat_pada timestamptz not null default now(),
  unique (user_id, nomor)
);

create table public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  nama text not null,
  harga integer not null check (harga >= 0),
  hpp integer not null default 0 check (hpp >= 0),
  jumlah integer not null check (jumlah > 0)
);

-- ---------- Hak akses Data API ----------

grant select, insert, update, delete
  on table public.products, public.transactions, public.transaction_items
  to authenticated;

-- ---------- Row Level Security (RLS) ----------

alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;

-- Policy untuk products
create policy "products_select_own"
  on public.products for select
  to authenticated
  using (user_id = auth.uid());

create policy "products_insert_own"
  on public.products for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "products_update_own"
  on public.products for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "products_delete_own"
  on public.products for delete
  to authenticated
  using (user_id = auth.uid());

-- Policy untuk transactions
create policy "transactions_select_own"
  on public.transactions for select
  to authenticated
  using (user_id = auth.uid());

create policy "transactions_insert_own"
  on public.transactions for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "transactions_update_own"
  on public.transactions for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "transactions_delete_own"
  on public.transactions for delete
  to authenticated
  using (user_id = auth.uid());

-- Policy untuk transaction_items
create policy "transaction_items_select_own"
  on public.transaction_items for select
  to authenticated
  using (user_id = auth.uid());

create policy "transaction_items_insert_own"
  on public.transaction_items for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "transaction_items_update_own"
  on public.transaction_items for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "transaction_items_delete_own"
  on public.transaction_items for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------- Fungsi simpan_transaksi ----------

create or replace function public.simpan_transaksi(
  p_jenis text,
  p_nama_pembeli text,
  p_uang_diterima integer,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item record;
  v_produk record;
  v_total integer := 0;
  v_total_hpp integer := 0;
  v_nomor integer;
  v_transaction_id uuid;
  v_nama_pembeli text := nullif(btrim(p_nama_pembeli), '');
begin
  -- 1. Validasi login, jenis pesanan, dan isi item
  if v_user_id is null then
    raise exception 'Silakan masuk terlebih dahulu.';
  end if;

  if p_jenis not in ('Makan di sini', 'Bawa pulang') then
    raise exception 'Jenis pesanan tidak valid.';
  end if;

  if p_items is null
    or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) = 0 then
    raise exception 'Pesanan tidak boleh kosong.';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id uuid, jumlah integer)
    where x.product_id is null or x.jumlah is null or x.jumlah <= 0
  ) then
    raise exception 'Setiap item pesanan harus memiliki menu dan jumlah lebih dari 0.';
  end if;

  -- 2 & 3. Kunci menu dari database (for update), cek stok, dan hitung total
  for v_item in
    select
      x.product_id,
      sum(x.jumlah)::integer as jumlah
    from jsonb_to_recordset(p_items) as x(product_id uuid, jumlah integer)
    group by x.product_id
    order by x.product_id
  loop
    select id, nama, harga, hpp, stok
    into v_produk
    from public.products
    where id = v_item.product_id
      and user_id = v_user_id
    for update;

    if not found then
      raise exception 'Menu tidak ditemukan.';
    end if;

    if v_produk.stok < v_item.jumlah then
      raise exception 'Stok % tinggal %.', v_produk.nama, v_produk.stok;
    end if;

    v_total := v_total + (v_produk.harga * v_item.jumlah);
    v_total_hpp := v_total_hpp + (coalesce(v_produk.hpp, 0) * v_item.jumlah);
  end loop;

  -- 4. Validasi uang diterima
  if p_uang_diterima is null or p_uang_diterima < v_total then
    raise exception 'Uang diterima kurang dari total transaksi.';
  end if;

  -- 5. Nomor transaksi urut per toko
  select coalesce(max(nomor), 0) + 1
  into v_nomor
  from public.transactions
  where user_id = v_user_id;

  -- 6. Simpan transaksi, item transaksi, dan kurangi stok
  insert into public.transactions (
    user_id,
    nomor,
    jenis,
    nama_pembeli,
    total,
    total_hpp,
    uang_diterima
  )
  values (
    v_user_id,
    v_nomor,
    p_jenis,
    v_nama_pembeli,
    v_total,
    v_total_hpp,
    p_uang_diterima
  )
  returning id into v_transaction_id;

  insert into public.transaction_items (
    user_id,
    transaction_id,
    product_id,
    nama,
    harga,
    hpp,
    jumlah
  )
  select
    v_user_id,
    v_transaction_id,
    p.id,
    p.nama,
    p.harga,
    coalesce(p.hpp, 0),
    agg.jumlah
  from (
    select
      x.product_id,
      sum(x.jumlah)::integer as jumlah
    from jsonb_to_recordset(p_items) as x(product_id uuid, jumlah integer)
    group by x.product_id
  ) as agg
  join public.products as p
    on p.id = agg.product_id
   and p.user_id = v_user_id;

  update public.products as p
  set stok = p.stok - agg.jumlah
  from (
    select
      x.product_id,
      sum(x.jumlah)::integer as jumlah
    from jsonb_to_recordset(p_items) as x(product_id uuid, jumlah integer)
    group by x.product_id
  ) as agg
  where p.id = agg.product_id
    and p.user_id = v_user_id;

  -- 7. Kembalikan id dan nomor
  return jsonb_build_object(
    'id', v_transaction_id,
    'nomor', v_nomor
  );
end;
$$;

revoke all on function public.simpan_transaksi(text, text, integer, jsonb) from public, anon;
grant execute on function public.simpan_transaksi(text, text, integer, jsonb) to authenticated;

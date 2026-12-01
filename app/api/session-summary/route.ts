import { NextResponse } from 'next/server';
import { getAuthenticatedCustomer, isPermittedAdminEmail } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const { user, customer } = await getAuthenticatedCustomer();
  if (!user || !customer) {
    return NextResponse.json({
      signedIn: false,
      fullName: null,
      role: null,
      cartCount: 0,
    });
  }

  const supabase = await createClient();
  const { data: items } = await supabase
    .from('cart_items')
    .select('quantity')
    .eq('customer_id', customer.customer_id);

  const cartCount = (items ?? []).reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  return NextResponse.json({
    signedIn: true,
    fullName: customer.full_name,
    role: isPermittedAdminEmail(user.email) ? 'admin' : 'customer',
    cartCount,
  });
}

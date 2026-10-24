import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VariantSelector } from "./VariantSelector";
vi.mock('./StorefrontCommerce',()=>({ghs:(n:number)=>`GHS ${n}`}));
afterEach(cleanup);
const v=(id:string,shade_name:string,size_label:string,stock=1)=>({id,shade_name,size_label,stock,price:100,sku:"",badge:"",active:true,sort_order:0,shade_hex:"#8B2635"});
it("disables sold-out shades and resolves shade then exact size",()=>{
 const onChange=vi.fn();render(<VariantSelector value={null} onChange={onChange} variants={[v("1","Ruby","30ml"),v("2","Ruby","50ml",0),v("3","Mocha","30ml",0)]}/>);
 expect(screen.getByRole('button',{name:'Mocha — unavailable'})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Ruby'}));
 expect(screen.getByRole('button',{name:/50ml/})).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:/30ml/}));expect(onChange).toHaveBeenLastCalledWith("1");
});

import assert from 'node:assert/strict';

// Exercise browser Tab traversal with real key presses. Observe document
// focus as well as the active element. A native dialog alone can still
// send Tab to the address bar when a user reaches either end.
export async function checkFocus(page,selector,label){
    const box=page.locator(selector);
    await box.waitFor({state:'visible'});
    const buttons=box.locator('button:visible:enabled, input:visible:enabled, select:visible:enabled, summary:visible, a[href]:visible, textarea:visible:enabled, [tabindex="0"]:visible:not(:disabled)');
    await buttons.first().waitFor();
    // Allow completion of a pending focus handoff after a lazy mount.
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const first=buttons.first(),last=buttons.last();
    const active=e=>e.ownerDocument.hasFocus()&&e===e.ownerDocument.activeElement;
    await first.focus();await page.keyboard.press('Shift+Tab');
    const backward=await last.evaluate(active);
    if(!backward)await page.bringToFront();
    await last.focus();await page.keyboard.press('Tab');
    const forward=await first.evaluate(active);
    if(!forward)await page.bringToFront();
    const n=await buttons.count();
    console.log(label,JSON.stringify({n,backward,forward}));
    assert.ok(n>0&&backward&&forward,label);
}

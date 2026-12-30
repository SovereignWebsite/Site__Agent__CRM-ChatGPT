      if(by==='ArrowDown'){
        // One keypress. Require real movement before counting stable frames.
        const start=Date.now()
        try {
          await page.waitForFunction(y=>scrollY>y,tall.scroll,{polling:'raf',timeout:3000})
        } catch(error) {
          console.error('No confirmed keyboard movement', {trial,root,base,width,
            before:tall.scroll,after:await read().then(m=>m.scroll)})
          throw error
        }
        const firstMs=Date.now()-start
        const stopped=await page.evaluate(()=>new Promise(resolve=>{
          const since=performance.now()
          let y=scrollY, changed=since, still=0
          function frame(now){
            if(scrollY!==y){y=scrollY;changed=now;still=0}
            else still++
            if(still>=4 && now-changed>=100) return resolve(true)
            if(now-since>=3000) return resolve(false)
            requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        }))
        assert.ok(stopped,'keyboard movement did not settle')
        console.log('key',trial?'trial':'control',root,base,width,firstMs,Date.now()-start)
      }

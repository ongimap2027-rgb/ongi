'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const context=vm.createContext({document:{querySelectorAll:()=>[]}});
for (const file of ['data','free-camping','photos','courses','themes','verified','map','naver-links','icons']) {
 const filename=path.join(root,file+'.js');
 vm.runInContext(fs.readFileSync(filename,'utf8'),context,{filename});
}
module.exports=vm.runInContext('({places,chabakExtras,photos,routes,courseStops,guideThemes,guideTags,themedPlaces,guideLink,guideGroup,tripUrl,mapLink,tripStops,eq,km,kmText,naverDrive,naverPlaceLink,icon,areaOnly, nearbyCandidate, winterNote,freeCampNotice})',context);

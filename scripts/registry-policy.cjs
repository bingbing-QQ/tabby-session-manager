'use strict';
const assert=require('assert/strict');
function parts(version){assert.match(version,/^\d+\.\d+\.\d+$/,'Expected a stable semantic version');return version.split('.').map(Number);}
function compareStable(left,right){const a=parts(left),b=parts(right);for(let index=0;index<3;index++)if(a[index]!==b[index])return a[index]<b[index]?-1:1;return 0;}
function assertTargetAhead(target,latest){assert(compareStable(target,latest)>0,'Refusing to move latest backward or sideways: registry latest='+latest+', target='+target);return true;}
module.exports={compareStable,assertTargetAhead};

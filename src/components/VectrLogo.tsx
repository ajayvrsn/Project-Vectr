import React from 'react';
import mark from '../art/vectr.svg';

export function VectrLogo() {
  return <span className="wordmark" aria-label="Vectr">
    <img src={mark} alt=""/>
    vectr
  </span>;
}

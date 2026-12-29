#include <bits/stdc++.h>
using namespace std;

#define fast_io ios_base::sync_with_stdio(false); cin.tie(NULL);
#define endl '\n'

using ll = long long;
using vi = vector<int>;
using vll = vector<ll>;

void solve() {
  string s; int o=0; int z=0;
 cin>>s;
 vll t; int ops=0;
for(ll i=0;i<s.size();i++){
if(s[i]==0) z++; else o++;
}
    for(ll i=0;i<s.size();i++){
        if(s[i]==0 ){ if(o!=0) {o--; t.push_back(1);} else ops++;}
            else {if(z!=0) {z--; t.push_back(0);} else ops++;} 
        for(ll i=0;i<t.size();i++){
            
        }
    }
}

int main() {
    fast_io;
    
    int t = 1;
    cin >> t;
    
    while (t--) {
        solve();
    }
    
    return 0;
}